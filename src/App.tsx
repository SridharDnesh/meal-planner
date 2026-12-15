import { useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  ShoppingBasket,
  UtensilsCrossed,
} from 'lucide-react';
import { DayCard } from './components/DayCard';
import { DayStrip } from './components/DayStrip';
import { DishBankView } from './components/DishBankView';
import { DishPickerModal } from './components/DishPickerModal';
import { ThreeDayPrepView } from './components/ThreeDayPrepView';
import { WhatsAppShareModal } from './components/WhatsAppShareModal';
import {
  addDaysISO,
  getEffectiveVegTags,
  getOrCreateDayPlan,
  getVegTagMeta,
  getWindowDateISOs,
  isPureVegDay,
} from './data/calendarDays';
import { BUILTIN_DISH_BANK } from './data/dishBank';
import { usePlannerStorage } from './hooks/usePlannerStorage';
import { Dish, MealSlotKey, PlannedMeal } from './types/planner';
import {
  autoFillDates,
  clearNonVegMeals,
  dishToPlannedMeal,
} from './utils/plannerLogic';
import { ShareMode } from './utils/whatsappFormatter';

export function App() {
  const {
    todayISO,
    weekStartISO,
    setWeekStartISO,
    selectedDateISO,
    setSelectedDateISO,
    daysByDate,
    setDaysByDate,
    customDishes,
    setCustomDishes,
    checkedPrepKeys,
    togglePrepChecked,
    preferredLanguage,
    setPreferredLanguage,
    lastSavedAt,
  } = usePlannerStorage();

  const [activeTab, setActiveTab] = useState<'planner' | 'prep' | 'dishes'>('planner');
  const [pickerSlot, setPickerSlot] = useState<MealSlotKey | null>(null);
  const [shareModalMode, setShareModalMode] = useState<ShareMode | null>(null);

  const weekDates = useMemo(
    () => getWindowDateISOs(weekStartISO, 7),
    [weekStartISO]
  );

  const allDishes = useMemo(
    () => [...customDishes, ...BUILTIN_DISH_BANK],
    [customDishes]
  );

  const activeDay = useMemo(
    () => getOrCreateDayPlan(daysByDate, selectedDateISO),
    [daysByDate, selectedDateISO]
  );

  const nextDay = useMemo(
    () => getOrCreateDayPlan(daysByDate, addDaysISO(selectedDateISO, 1)),
    [daysByDate, selectedDateISO]
  );

  const handleShiftWeek = (deltaDays: number) => {
    const nextStart = addDaysISO(weekStartISO, deltaDays);
    setWeekStartISO(nextStart);
    setSelectedDateISO(nextStart);
  };

  const handleJumpToday = () => {
    setWeekStartISO(todayISO);
    setSelectedDateISO(todayISO);
  };

  const handleAutoFillWeek = () => {
    setDaysByDate((prev) => autoFillDates(prev, weekDates, allDishes, false));
  };

  const handleToggleCustomVeg = () => {
    setDaysByDate((prev) => {
      const current = getOrCreateDayPlan(prev, selectedDateISO);
      return {
        ...prev,
        [selectedDateISO]: {
          ...current,
          customVeg: !current.customVeg,
        },
      };
    });
  };

  const handleClearNonVegConflicts = () => {
    setDaysByDate((prev) => {
      const current = getOrCreateDayPlan(prev, selectedDateISO);
      return {
        ...prev,
        [selectedDateISO]: clearNonVegMeals(current),
      };
    });
  };

  const handleAssignDish = (dish: Dish) => {
    if (!pickerSlot) return;
    if (isPureVegDay(activeDay) && dish.category === 'non_veg') return;

    const meal = dishToPlannedMeal(dish);
    setDaysByDate((prev) => {
      const current = getOrCreateDayPlan(prev, selectedDateISO);
      return {
        ...prev,
        [selectedDateISO]: {
          ...current,
          meals: { ...current.meals, [pickerSlot]: meal },
        },
      };
    });
    setPickerSlot(null);
  };

  const handleAddCustomDishAndAssign = (dish: Dish) => {
    setCustomDishes((prev) => [dish, ...prev]);
    handleAssignDish(dish);
  };

  const handleClearMealSlot = (slot: MealSlotKey) => {
    setDaysByDate((prev) => {
      const current = getOrCreateDayPlan(prev, selectedDateISO);
      const nextMeals = { ...current.meals };
      delete nextMeals[slot];
      return {
        ...prev,
        [selectedDateISO]: { ...current, meals: nextMeals },
      };
    });
  };

  const handleUpdateMealDetails = (
    slot: MealSlotKey,
    updates: Pick<
      PlannedMeal,
      'noteEn' | 'noteTa' | 'nightBeforePrepEn' | 'nightBeforePrepTa'
    >
  ) => {
    setDaysByDate((prev) => {
      const current = getOrCreateDayPlan(prev, selectedDateISO);
      const existing = current.meals[slot];
      if (!existing) return prev;
      return {
        ...prev,
        [selectedDateISO]: {
          ...current,
          meals: {
            ...current.meals,
            [slot]: { ...existing, ...updates },
          },
        },
      };
    });
  };

  const vegReasonLabel = getEffectiveVegTags(activeDay)
    .map((t) => getVegTagMeta(t).labelEn)
    .join(', ');

  return (
    <div className="app-shell">
      <header className="top-header">
        <div className="container">
          <div className="header-row">
            <div className="brand-block">
              <h1>🌿 Amma &amp; Me • Diet Planner</h1>
            </div>
            {lastSavedAt && (
              <span className="saved-pill">
                <CheckCircle2 size={12} /> Auto-saved
              </span>
            )}
          </div>

          <nav className="nav-tabs three-tabs" aria-label="Main sections">
            <button
              type="button"
              className={`nav-tab ${activeTab === 'planner' ? 'active' : ''}`}
              onClick={() => setActiveTab('planner')}
            >
              <CalendarDays size={16} />
              Planner
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'prep' ? 'active' : ''}`}
              onClick={() => setActiveTab('prep')}
            >
              <ShoppingBasket size={16} />
              3-Day Prep
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'dishes' ? 'active' : ''}`}
              onClick={() => setActiveTab('dishes')}
            >
              <UtensilsCrossed size={16} />
              Dish Bank
            </button>
          </nav>
        </div>
      </header>

      <main className="container">
        {activeTab === 'planner' && (
          <>
            <DayStrip
              weekDates={weekDates}
              todayISO={todayISO}
              selectedDateISO={selectedDateISO}
              daysByDate={daysByDate}
              onSelectDate={setSelectedDateISO}
              onShiftWeek={handleShiftWeek}
              onJumpToday={handleJumpToday}
              onAutoFillWeek={handleAutoFillWeek}
            />

            <DayCard
              day={activeDay}
              todayISO={todayISO}
              onToggleCustomVeg={handleToggleCustomVeg}
              onClearNonVegConflicts={handleClearNonVegConflicts}
              onOpenDishPicker={(slot) => setPickerSlot(slot)}
              onClearMealSlot={handleClearMealSlot}
              onUpdateMealDetails={handleUpdateMealDetails}
              onOpenWhatsAppShare={(mode = 'selected') => setShareModalMode(mode)}
            />
          </>
        )}

        {activeTab === 'prep' && (
          <div style={{ marginTop: '14px' }}>
            <ThreeDayPrepView
              daysByDate={daysByDate}
              startDateISO={selectedDateISO}
              checkedKeys={checkedPrepKeys}
              onToggleChecked={togglePrepChecked}
              language={preferredLanguage}
              onChangeLanguage={setPreferredLanguage}
            />
          </div>
        )}

        {activeTab === 'dishes' && (
          <div style={{ marginTop: '14px' }}>
            <DishBankView
              builtInDishes={BUILTIN_DISH_BANK}
              customDishes={customDishes}
              onAddDish={(dish) => setCustomDishes((prev) => [dish, ...prev])}
              onUpdateDish={(updated) =>
                setCustomDishes((prev) =>
                  prev.map((d) => (d.id === updated.id ? updated : d))
                )
              }
              onDeleteDish={(id) =>
                setCustomDishes((prev) => prev.filter((d) => d.id !== id))
              }
            />
          </div>
        )}
      </main>

      {pickerSlot && (
        <DishPickerModal
          slot={pickerSlot}
          isPureVeg={isPureVegDay(activeDay)}
          vegReasonLabel={vegReasonLabel}
          allDishes={allDishes}
          onSelectDish={handleAssignDish}
          onAddCustomDish={handleAddCustomDishAndAssign}
          onClose={() => setPickerSlot(null)}
        />
      )}

      {shareModalMode && (
        <WhatsAppShareModal
          day={activeDay}
          nextDay={nextDay}
          initialMode={shareModalMode}
          language={preferredLanguage}
          onChangeLanguage={setPreferredLanguage}
          onClose={() => setShareModalMode(null)}
        />
      )}
    </div>
  );
}

export default App;
