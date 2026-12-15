import React, { useState } from 'react';
import {
  AlertTriangle,
  Dumbbell,
  Edit3,
  Flame,
  Leaf,
  MessageCircle,
  Moon,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  getCalendarDateInfo,
  getEffectiveVegTags,
  getVegTagMeta,
  isPureVegDay,
  MEAL_SLOTS,
} from '../data/calendarDays';
import { DISH_IMAGES, USER_DIET_PROFILE } from '../data/dishBank';
import { DayPlan, MealSlotKey, PlannedMeal } from '../types/planner';
import {
  getConflictingNonVegSlots,
  getDayNutritionTotals,
} from '../utils/plannerLogic';
import { getAutoTamilEvents } from '../utils/tamilCalendar';

interface DayCardProps {
  day: DayPlan;
  todayISO: string;
  onToggleCustomVeg: () => void;
  onClearNonVegConflicts: () => void;
  onOpenDishPicker: (slot: MealSlotKey) => void;
  onClearMealSlot: (slot: MealSlotKey) => void;
  onUpdateMealDetails: (
    slot: MealSlotKey,
    updates: Pick<
      PlannedMeal,
      'noteEn' | 'noteTa' | 'nightBeforePrepEn' | 'nightBeforePrepTa'
    >
  ) => void;
  onOpenWhatsAppShare: (defaultMode?: 'selected' | 'tomorrow') => void;
}

export const DayCard: React.FC<DayCardProps> = ({
  day,
  todayISO,
  onToggleCustomVeg,
  onClearNonVegConflicts,
  onOpenDishPicker,
  onClearMealSlot,
  onUpdateMealDetails,
  onOpenWhatsAppShare,
}) => {
  const [editingSlot, setEditingSlot] = useState<MealSlotKey | null>(null);
  const [draftNoteEn, setDraftNoteEn] = useState('');
  const [draftPrepEn, setDraftPrepEn] = useState('');

  const info = getCalendarDateInfo(day.dateISO);
  const autoEvents = getAutoTamilEvents(day.dateISO);
  const effectiveTags = getEffectiveVegTags(day);
  const pureVeg = isPureVegDay(day);
  const conflictingSlots = pureVeg ? getConflictingNonVegSlots(day) : [];
  const isToday = day.dateISO === todayISO;
  const totals = getDayNutritionTotals(day);

  const calPct = Math.min(
    100,
    Math.round((totals.calories / USER_DIET_PROFILE.targetCalories) * 100)
  );
  const proPct = Math.min(
    100,
    Math.round((totals.proteinG / USER_DIET_PROFILE.targetProteinG) * 100)
  );

  const startEditing = (slot: MealSlotKey, meal: PlannedMeal) => {
    setEditingSlot(slot);
    setDraftNoteEn(meal.noteEn);
    setDraftPrepEn(meal.nightBeforePrepEn ?? '');
  };

  const saveEditing = (slot: MealSlotKey) => {
    onUpdateMealDetails(slot, {
      noteEn: draftNoteEn.trim(),
      noteTa: '',
      nightBeforePrepEn: draftPrepEn.trim() || undefined,
      nightBeforePrepTa: undefined,
    });
    setEditingSlot(null);
  };

  return (
    <article
      className={`day-card ${pureVeg ? 'pure-veg-card' : ''}`}
      aria-label={`${info.formattedEn} Planner`}
    >
      {/* Clean Hero Header */}
      <div className="day-card-hero">
        <div className="day-hero-top">
          <div className="day-title-group">
            <h2>
              {isToday ? 'Today • ' : ''}
              {info.formattedEn}
            </h2>
            <p className="day-tamil-date">{info.formattedTa}</p>
          </div>

          <button
            type="button"
            className="btn btn-whatsapp"
            onClick={() => onOpenWhatsAppShare('selected')}
          >
            <MessageCircle size={18} />
            Send to Amma
          </button>
        </div>

        {/* Auto-detected Tamil Calendar Status + Simple Custom Veg Toggle */}
        <div className={`status-banner ${pureVeg ? 'veg' : 'regular'}`}>
          <div className="status-banner-title">
            {pureVeg ? (
              <>
                <Leaf size={17} color="#15803d" />
                <span>
                  Pure Veg •{' '}
                  {effectiveTags
                    .map((t) => `${getVegTagMeta(t).labelEn} (${getVegTagMeta(t).labelTa})`)
                    .join(' + ')}
                </span>
              </>
            ) : (
              <span>
                {info.weekdayIndex === 0
                  ? '🍛 Sunday Special Day • Biryani & Home Meals'
                  : 'Regular Day • Veg & Lean Non-Veg'}
              </span>
            )}
          </div>

          {autoEvents.length === 0 ? (
            <button
              type="button"
              className={`veg-chip btn-sm ${day.customVeg ? 'active' : ''}`}
              onClick={onToggleCustomVeg}
            >
              <Leaf size={13} />
              {day.customVeg ? 'Custom Veg ON' : 'Mark Pure Veg'}
            </button>
          ) : (
            <span className="auto-tag-pill">Auto Tamil Calendar</span>
          )}
        </div>

        {/* Weight-Loss Calorie & Protein Bar (187cm • 110kg -> 85kg • 6d Gym + 10k Steps) */}
        <div className="macro-strip">
          <div className="macro-goal-caption">
            <span>
              Goal: <strong>110kg → 85kg</strong> (187cm • 6d Gym + 10k Steps)
            </span>
          </div>
          <div className="macro-bars-grid">
            <div className="macro-metric">
              <div className="macro-metric-label">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Flame size={13} color="#c2410c" /> Calories
                </span>
                <strong>
                  {totals.calories} / {USER_DIET_PROFILE.targetCalories} kcal
                </strong>
              </div>
              <div className="macro-bar-track">
                <div
                  className="macro-bar-fill cal"
                  style={{ width: `${calPct}%` }}
                />
              </div>
            </div>

            <div className="macro-metric">
              <div className="macro-metric-label">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Dumbbell size={13} color="#15803d" /> Protein
                </span>
                <strong>
                  {totals.proteinG}g / {USER_DIET_PROFILE.targetProteinG}g
                </strong>
              </div>
              <div className="macro-bar-track">
                <div
                  className="macro-bar-fill pro"
                  style={{ width: `${proPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Guardrail Conflict Alert (only if needed) */}
      {conflictingSlots.length > 0 && (
        <div className="conflict-banner" role="alert">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
            <AlertTriangle size={18} />
            <span>
              Pure Veg Guardrail: Remove Non-Veg from{' '}
              {conflictingSlots
                .map((s) => MEAL_SLOTS.find((m) => m.key === s)?.labelEn)
                .join(', ')}
              .
            </span>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onClearNonVegConflicts}
          >
            Clear Non-Veg
          </button>
        </div>
      )}

      {/* 4 Compact Visual Meal Rows */}
      <div className="meal-slots-list">
        {MEAL_SLOTS.map((slotMeta) => {
          const meal = day.meals[slotMeta.key];
          const isConflicting = pureVeg && meal?.category === 'non_veg';
          const isEditing = editingSlot === slotMeta.key;

          return (
            <section
              key={slotMeta.key}
              className={`meal-slot-card compact-slot ${isConflicting ? 'is-conflict' : ''}`}
              aria-label={slotMeta.labelEn}
            >
              <div className="compact-slot-top">
                <div className="slot-label-wrap">
                  <span className="slot-emoji" aria-hidden="true">
                    {slotMeta.emoji}
                  </span>
                  <span className="slot-name-en">{slotMeta.labelEn}</span>
                  <span className="slot-name-ta">({slotMeta.labelTa})</span>
                </div>

                {meal ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span className={`diet-badge ${meal.category}`}>
                      {meal.category === 'veg' ? '🟢 Veg' : '🔴 Non-Veg'}
                    </span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onOpenDishPicker(slotMeta.key)}
                      title="Change dish"
                      aria-label={`Change ${slotMeta.labelEn}`}
                    >
                      <RefreshCw size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onClearMealSlot(slotMeta.key)}
                      title="Remove meal"
                      aria-label={`Remove ${slotMeta.labelEn}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => onOpenDishPicker(slotMeta.key)}
                  >
                    <Plus size={15} /> Add
                  </button>
                )}
              </div>

              {meal && (
                <div className="meal-visual-row">
                  <img
                    src={meal.imageUrl || DISH_IMAGES.meals}
                    alt={meal.nameEn}
                    className="dish-thumb"
                    loading="lazy"
                  />

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="dish-name-en">{meal.nameEn}</div>
                    {meal.nameTa && meal.nameTa !== meal.nameEn && (
                      <div className="dish-name-ta">{meal.nameTa}</div>
                    )}
                    <div className="dish-macro-pill-row">
                      <span className="macro-chip">
                        {meal.calories ?? 0} kcal • {meal.proteinG ?? 0}g protein
                      </span>
                    </div>

                    {isEditing ? (
                      <div className="meal-notes-grid" style={{ marginTop: '8px' }}>
                        <input
                          type="text"
                          className="inline-input"
                          value={draftNoteEn}
                          onChange={(e) => setDraftNoteEn(e.target.value)}
                          placeholder="Cooking & portion note for Mom..."
                          aria-label="Cooking note for Mom"
                        />
                        <input
                          type="text"
                          className="inline-input"
                          value={draftPrepEn}
                          onChange={(e) => setDraftPrepEn(e.target.value)}
                          placeholder="Night-before soak / prep reminder (optional)..."
                          aria-label="Night-before prep reminder"
                        />
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setEditingSlot(null)}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => saveEditing(slotMeta.key)}
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="compact-meta-row">
                        <button
                          type="button"
                          className="inline-note-btn"
                          onClick={() => startEditing(slotMeta.key, meal)}
                        >
                          <Edit3 size={12} />
                          <span>{meal.noteEn || 'Add cooking note for Mom...'}</span>
                        </button>
                        {meal.nightBeforePrepEn && (
                          <div className="prep-pill">
                            <Moon size={12} /> {meal.nightBeforePrepEn}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </article>
  );
};
