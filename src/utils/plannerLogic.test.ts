import { describe, expect, it } from 'vitest';
import { getWindowDateISOs, isPureVegDay, MEAL_SLOT_ORDER } from '../data/calendarDays';
import { BUILTIN_DISH_BANK } from '../data/dishBank';
import {
  aggregateThreeDayPrep,
  autoFillDates,
  canAssignCategoryToDay,
  clearNonVegMeals,
  dishToPlannedMeal,
  getConflictingNonVegSlots,
  getDayNutritionTotals,
} from './plannerLogic';
import { getAutoTamilEvents } from './tamilCalendar';
import { formatDayWhatsAppMessage } from './whatsappFormatter';

describe('Generic Tamil Diet Planner & Panchangam Engine', () => {
  it('automatically detects Sani Kilamai, Amavasai, Ekadashi, Pradosham, and Sashti', () => {
    expect(getAutoTamilEvents('2026-12-04')).toContain('ekadashi');
    expect(getAutoTamilEvents('2026-12-06')).toContain('pradosham');
    expect(getAutoTamilEvents('2026-12-08')).toContain('amavasai');
    expect(getAutoTamilEvents('2026-12-15')).toContain('shasti');
    expect(getAutoTamilEvents('2026-12-19')).toContain('sani_kilamai');
    expect(getAutoTamilEvents('2026-12-20')).toContain('ekadashi');
    expect(getAutoTamilEvents('2026-12-21')).toContain('pradosham');
    expect(getAutoTamilEvents('2027-01-03')).toContain('ekadashi');
    expect(getAutoTamilEvents('2027-01-05')).toContain('pradosham');
    expect(getAutoTamilEvents('2027-01-07')).toContain('amavasai');
  });

  it('enforces Pure Veg guardrails on Tamil Calendar days and customVeg days', () => {
    // 2026-12-15 is Sashti (auto Pure Veg)
    const sashtiDay = { dateISO: '2026-12-15', meals: {} };
    expect(isPureVegDay(sashtiDay)).toBe(true);
    expect(canAssignCategoryToDay(sashtiDay, 'non_veg')).toBe(false);

    // 2026-12-16 is a regular Wednesday
    const wedDay = { dateISO: '2026-12-16', meals: {} };
    expect(isPureVegDay(wedDay)).toBe(false);
    expect(canAssignCategoryToDay(wedDay, 'non_veg')).toBe(true);

    // Toggle customVeg on a day that had chicken
    const chicken = BUILTIN_DISH_BANK.find((d) => d.id === 'ln-tawa-chicken')!;
    const wedWithChicken = {
      dateISO: '2026-12-16',
      customVeg: true,
      meals: { lunch: dishToPlannedMeal(chicken) },
    };
    expect(isPureVegDay(wedWithChicken)).toBe(true);
    expect(getConflictingNonVegSlots(wedWithChicken)).toEqual(['lunch']);

    const cleaned = clearNonVegMeals(wedWithChicken);
    expect(getConflictingNonVegSlots(cleaned)).toEqual([]);
  });

  it('autoFillDates populates any 7-day window and never places non-veg on Tamil Pure Veg days', () => {
    const weekDates = getWindowDateISOs('2026-12-15', 7); // Dec 15 (Sashti) .. Dec 21 (Pradosham)
    const filled = autoFillDates({}, weekDates, BUILTIN_DISH_BANK, true);

    weekDates.forEach((dateISO) => {
      const day = filled[dateISO];
      expect(day).toBeDefined();
      MEAL_SLOT_ORDER.forEach((slot) => {
        const meal = day.meals[slot];
        expect(meal).toBeDefined();
        if (isPureVegDay(day)) {
          expect(meal?.category).toBe('veg');
        }
      });
    });
  });

  it('aggregates 3-day soaking reminders and groceries for any start date', () => {
    const sundal = BUILTIN_DISH_BANK.find((d) => d.id === 'sn-channa-sundal')!;
    const pesarattu = BUILTIN_DISH_BANK.find((d) => d.id === 'bf-pesarattu')!;

    const daysByDate = {
      '2026-12-16': {
        dateISO: '2026-12-16',
        meals: { snack: dishToPlannedMeal(sundal) },
      },
      '2026-12-17': {
        dateISO: '2026-12-17',
        meals: { breakfast: dishToPlannedMeal(pesarattu) },
      },
    };

    const summary = aggregateThreeDayPrep(daysByDate, '2026-12-15');
    expect(summary.totalPlannedMeals).toBe(2);
    expect(summary.soakingReminders).toHaveLength(2);
    expect(summary.soakingReminders[0].reminderEn).toContain('black channa');
    expect(summary.soakingReminders[1].reminderEn).toContain('green gram');
  });

  it('formats English, Tamil, and Bilingual WhatsApp messages with night-before prep', () => {
    const ragiDosa = BUILTIN_DISH_BANK.find((d) => d.id === 'bf-ragi-dosa')!;
    const sundal = BUILTIN_DISH_BANK.find((d) => d.id === 'sn-channa-sundal')!;

    const day1 = {
      dateISO: '2026-12-15', // Auto Sashti
      meals: { breakfast: dishToPlannedMeal(ragiDosa) },
    };
    const day2 = {
      dateISO: '2026-12-16',
      meals: { snack: dishToPlannedMeal(sundal) },
    };

    const msgBi = formatDayWhatsAppMessage({
      day: day1,
      nextDay: day2,
      language: 'bilingual',
      shareMode: 'selected',
      includePrepReminders: true,
    });
    expect(msgBi).toContain('Sashti');
    expect(msgBi).toContain('2 Ragi Dosas');
    expect(msgBi).toContain('Soak black channa');
    // Ensure no surrogate-pair emojis (which turn into ? in some WhatsApp clients)
    expect(/[\uD800-\uDFFF]/.test(msgBi)).toBe(false);
  });

  it('schedules Sunday Biryani appropriately on regular vs Ekadashi Sundays and sums macros', () => {
    // 2026-12-20 is Sunday + Vaikunta Ekadashi (Pure Veg) -> Veg Biryani
    // 2026-12-27 is regular Sunday -> Chicken Biryani
    const filled = autoFillDates(
      {},
      ['2026-12-20', '2026-12-27'],
      BUILTIN_DISH_BANK,
      true
    );

    expect(filled['2026-12-20'].meals.lunch?.dishId).toBe('ln-sunday-veg-biryani');
    expect(filled['2026-12-20'].meals.lunch?.category).toBe('veg');
    expect(filled['2026-12-27'].meals.lunch?.dishId).toBe('ln-sunday-chicken-biryani');

    const totals = getDayNutritionTotals(filled['2026-12-27']);
    expect(totals.plannedCount).toBe(4);
    expect(totals.calories).toBeGreaterThan(1500);
    expect(totals.proteinG).toBeGreaterThan(70);

    BUILTIN_DISH_BANK.forEach((dish) => {
      expect(dish.imageUrl).toBeTruthy();
      expect(dish.calories).toBeGreaterThan(0);
      expect(dish.proteinG).toBeGreaterThan(0);
    });
  });
});
