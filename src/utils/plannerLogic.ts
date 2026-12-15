import {
  addDaysISO,
  getCalendarDateInfo,
  getOrCreateDayPlan,
  isPureVegDay,
  MEAL_SLOT_ORDER,
} from '../data/calendarDays';
import {
  DayPlan,
  Dish,
  DishCategory,
  GroceryAisle,
  MealSlotKey,
  PlannedMeal,
} from '../types/planner';

export function dishToPlannedMeal(dish: Dish): PlannedMeal {
  return {
    dishId: dish.id,
    nameEn: dish.nameEn,
    nameTa: dish.nameTa,
    category: dish.category,
    imageUrl: dish.imageUrl,
    calories: dish.calories,
    proteinG: dish.proteinG,
    noteEn: dish.defaultNoteEn,
    noteTa: dish.defaultNoteTa,
    nightBeforePrepEn: dish.defaultPrepEn,
    nightBeforePrepTa: dish.defaultPrepTa,
    ingredients: dish.ingredients,
  };
}

export function getDayNutritionTotals(day: DayPlan): {
  calories: number;
  proteinG: number;
  plannedCount: number;
} {
  let calories = 0;
  let proteinG = 0;
  let plannedCount = 0;

  for (const slot of MEAL_SLOT_ORDER) {
    const meal = day.meals[slot];
    if (!meal) continue;
    plannedCount += 1;
    calories += meal.calories ?? 0;
    proteinG += meal.proteinG ?? 0;
  }

  return { calories, proteinG, plannedCount };
}

export function canAssignCategoryToDay(day: DayPlan, category: DishCategory): boolean {
  return !(isPureVegDay(day) && category === 'non_veg');
}

export function getConflictingNonVegSlots(day: DayPlan): MealSlotKey[] {
  return MEAL_SLOT_ORDER.filter((slot) => day.meals[slot]?.category === 'non_veg');
}

export function clearNonVegMeals(day: DayPlan): DayPlan {
  const nextMeals: Partial<Record<MealSlotKey, PlannedMeal>> = { ...day.meals };
  for (const slot of MEAL_SLOT_ORDER) {
    if (nextMeals[slot]?.category === 'non_veg') {
      delete nextMeals[slot];
    }
  }
  return { ...day, meals: nextMeals };
}

function pickNextDish(
  candidates: Dish[],
  lastDishId: string | undefined,
  offset: number
): Dish | undefined {
  if (candidates.length === 0) return undefined;
  const startIdx = offset % candidates.length;
  for (let i = 0; i < candidates.length; i++) {
    const candidate = candidates[(startIdx + i) % candidates.length];
    if (candidate.id !== lastDishId || candidates.length === 1) {
      return candidate;
    }
  }
  return candidates[startIdx];
}

/**
 * Auto-fills empty slots (or replaces all slots when overwrite=true) for a list of dateISOs:
 * - Respects Tamil Calendar Pure Veg days & custom Veg days.
 * - Automatically schedules Sunday Biryani on Sundays (Chicken Biryani on regular Sundays,
 *   or Veg Soya & Paneer Biryani if that Sunday falls on Ekadashi/Amavasai/etc.).
 * - Schedules home-style Tamil Meals on Mon-Sat lunches, and Dosa/Pongal/Variety Rice breakfasts & Dosa dinners.
 */
export function autoFillDates(
  daysByDate: Record<string, DayPlan>,
  dateISOs: string[],
  dishBank: Dish[],
  overwrite = false
): Record<string, DayPlan> {
  const nextMap = { ...daysByDate };
  const lastPickedBySlot: Partial<Record<MealSlotKey, string>> = {};

  dateISOs.forEach((dateISO, dayIdx) => {
    const existing = getOrCreateDayPlan(nextMap, dateISO);
    const pureVeg = isPureVegDay(existing);
    const dateInfo = getCalendarDateInfo(dateISO);
    const isSunday = dateInfo.weekdayIndex === 0;

    const nextMeals: Partial<Record<MealSlotKey, PlannedMeal>> = overwrite
      ? {}
      : { ...existing.meals };

    MEAL_SLOT_ORDER.forEach((slot, slotIdx) => {
      if (!overwrite && nextMeals[slot]) {
        lastPickedBySlot[slot] = nextMeals[slot]!.dishId;
        return;
      }

      const slotDishes = dishBank.filter((d) => d.slot === slot);
      const allowedDishes = pureVeg
        ? slotDishes.filter((d) => d.category === 'veg')
        : slotDishes;

      if (allowedDishes.length === 0) return;

      let pool = allowedDishes;

      if (slot === 'lunch') {
        if (isSunday) {
          const biryaniPool = allowedDishes.filter((d) => d.styleTag === 'biryani');
          if (biryaniPool.length > 0) pool = biryaniPool;
        } else {
          const weekdayMeals = allowedDishes.filter((d) => d.styleTag !== 'biryani');
          if (weekdayMeals.length > 0) pool = weekdayMeals;
        }
      } else if (!pureVeg && dayIdx % 2 === 0) {
        const highProtein = allowedDishes.filter((d) => d.category === 'non_veg');
        if (highProtein.length > 0) pool = highProtein;
      }

      const chosen = pickNextDish(pool, lastPickedBySlot[slot], dayIdx + slotIdx);
      if (chosen) {
        lastPickedBySlot[slot] = chosen.id;
        nextMeals[slot] = dishToPlannedMeal(chosen);
      }
    });

    nextMap[dateISO] = { ...existing, meals: nextMeals };
  });

  return nextMap;
}

export interface PrepReminderEntry {
  key: string;
  targetDateISO: string;
  prepNightLabelEn: string;
  prepNightLabelTa: string;
  slot: MealSlotKey;
  dishNameEn: string;
  dishNameTa: string;
  reminderEn: string;
  reminderTa: string;
}

export interface AggregatedIngredient {
  key: string;
  nameEn: string;
  nameTa: string;
  aisle: GroceryAisle;
  occurrences: number;
  quantityHints: string[];
  dateLabels: string[];
}

export interface ThreeDayPrepSummary {
  windowDates: string[];
  startDateISO: string;
  endDateISO: string;
  soakingReminders: PrepReminderEntry[];
  ingredientsByAisle: Record<GroceryAisle, AggregatedIngredient[]>;
  totalPlannedMeals: number;
}

export function aggregateThreeDayPrep(
  daysByDate: Record<string, DayPlan>,
  startDateISO: string
): ThreeDayPrepSummary {
  const windowDates = [
    startDateISO,
    addDaysISO(startDateISO, 1),
    addDaysISO(startDateISO, 2),
  ];

  const soakingReminders: PrepReminderEntry[] = [];
  const ingredientMap = new Map<string, AggregatedIngredient>();
  let totalPlannedMeals = 0;

  windowDates.forEach((dateISO) => {
    const day = getOrCreateDayPlan(daysByDate, dateISO);
    const prevDateISO = addDaysISO(dateISO, -1);
    const prevInfo = getCalendarDateInfo(prevDateISO);
    const targetInfo = getCalendarDateInfo(dateISO);

    const prepNightLabelEn = `${prevInfo.formattedEn} night → for ${targetInfo.monthShortEn} ${targetInfo.dayOfMonth}`;
    const prepNightLabelTa = `${prevInfo.formattedTa} இரவு → ${targetInfo.monthTa} ${targetInfo.dayOfMonth}-க்கு`;

    MEAL_SLOT_ORDER.forEach((slot) => {
      const meal = day.meals[slot];
      if (!meal) return;
      totalPlannedMeals += 1;

      const prepEn = meal.nightBeforePrepEn?.trim();
      const prepTa = meal.nightBeforePrepTa?.trim();
      if (prepEn || prepTa) {
        soakingReminders.push({
          key: `prep-${dateISO}-${slot}-${meal.dishId}`,
          targetDateISO: dateISO,
          prepNightLabelEn,
          prepNightLabelTa,
          slot,
          dishNameEn: meal.nameEn,
          dishNameTa: meal.nameTa || meal.nameEn,
          reminderEn: prepEn || prepTa || '',
          reminderTa: prepTa || prepEn || '',
        });
      }

      meal.ingredients.forEach((ing) => {
        const key = `${ing.aisle}::${ing.id || ing.nameEn.trim().toLowerCase()}`;
        const shortDate = `${targetInfo.monthShortEn} ${targetInfo.dayOfMonth}`;
        const existing = ingredientMap.get(key);
        if (existing) {
          existing.occurrences += 1;
          if (ing.quantityHint && !existing.quantityHints.includes(ing.quantityHint)) {
            existing.quantityHints.push(ing.quantityHint);
          }
          if (!existing.dateLabels.includes(shortDate)) {
            existing.dateLabels.push(shortDate);
          }
        } else {
          ingredientMap.set(key, {
            key,
            nameEn: ing.nameEn,
            nameTa: ing.nameTa || ing.nameEn,
            aisle: ing.aisle,
            occurrences: 1,
            quantityHints: ing.quantityHint ? [ing.quantityHint] : [],
            dateLabels: [shortDate],
          });
        }
      });
    });
  });

  const ingredientsByAisle: Record<GroceryAisle, AggregatedIngredient[]> = {
    produce: [],
    grains_pulses: [],
    dairy_spices: [],
    protein_nonveg: [],
  };

  ingredientMap.forEach((item) => {
    ingredientsByAisle[item.aisle].push(item);
  });

  (Object.keys(ingredientsByAisle) as GroceryAisle[]).forEach((aisle) => {
    ingredientsByAisle[aisle].sort(
      (a, b) => b.occurrences - a.occurrences || a.nameEn.localeCompare(b.nameEn)
    );
  });

  return {
    windowDates,
    startDateISO: windowDates[0],
    endDateISO: windowDates[windowDates.length - 1],
    soakingReminders,
    ingredientsByAisle,
    totalPlannedMeals,
  };
}
