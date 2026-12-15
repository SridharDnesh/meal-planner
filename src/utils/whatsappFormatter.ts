import {
  getCalendarDateInfo,
  getEffectiveVegTags,
  getVegTagMeta,
  isPureVegDay,
  MEAL_SLOTS,
} from '../data/calendarDays';
import { GROCERY_AISLE_META } from '../data/dishBank';
import { DayPlan, GroceryAisle, ShareLanguage } from '../types/planner';
import { ThreeDayPrepSummary } from './plannerLogic';

export type ShareMode = 'selected' | 'tomorrow';

interface FormatDayOptions {
  day: DayPlan;
  nextDay?: DayPlan;
  language: ShareLanguage;
  shareMode: ShareMode;
  includePrepReminders: boolean;
}

export function formatDayWhatsAppMessage({
  day,
  nextDay,
  language,
  shareMode,
  includePrepReminders,
}: FormatDayOptions): string {
  const info = getCalendarDateInfo(day.dateISO);
  const pureVeg = isPureVegDay(day);
  const effectiveTags = getEffectiveVegTags(day);
  const vegTagLabelsEn = effectiveTags.map((t) => getVegTagMeta(t).labelEn).join(', ');
  const vegTagLabelsTa = effectiveTags.map((t) => getVegTagMeta(t).labelTa).join(', ');

  const lines: string[] = [];

  if (language === 'en') {
    const prefix = shareMode === 'tomorrow' ? "Tomorrow's Menu" : 'Menu';
    lines.push(`🙏 *Amma, ${prefix} — ${info.formattedEn}*`);
    if (pureVeg) {
      lines.push(`🌿 *Pure Veg Day* (${vegTagLabelsEn})`);
    }
    lines.push('');

    MEAL_SLOTS.forEach((slotMeta) => {
      const meal = day.meals[slotMeta.key];
      if (!meal) return;
      const badge = meal.category === 'veg' ? '🟢 Veg' : '🔴 Non-Veg';
      lines.push(`${slotMeta.emoji} *${slotMeta.labelEn}:* ${meal.nameEn} (${badge})`);
      if (meal.noteEn.trim()) {
        lines.push(`   _${meal.noteEn.trim()}_`);
      }
    });
  } else if (language === 'ta') {
    const prefix = shareMode === 'tomorrow' ? 'நாளைய உணவு' : 'இன்றைய உணவு';
    lines.push(`🙏 *அம்மா, ${prefix} — ${info.formattedTa}*`);
    if (pureVeg) {
      lines.push(`🌿 *சுத்த சைவ நாள்* (${vegTagLabelsTa})`);
    }
    lines.push('');

    MEAL_SLOTS.forEach((slotMeta) => {
      const meal = day.meals[slotMeta.key];
      if (!meal) return;
      const badge = meal.category === 'veg' ? '🟢 சைவம்' : '🔴 அசைவம்';
      const dishTitle = meal.nameTa.trim() || meal.nameEn;
      lines.push(`${slotMeta.emoji} *${slotMeta.labelTa}:* ${dishTitle} (${badge})`);
      const note = meal.noteTa.trim() || meal.noteEn.trim();
      if (note) {
        lines.push(`   _${note}_`);
      }
    });
  } else {
    const prefix = shareMode === 'tomorrow' ? "Tomorrow's Menu / நாளைய உணவு" : 'Menu / உணவு';
    lines.push(`🙏 *Amma, ${prefix} — ${info.formattedEn} (${info.formattedTa})*`);
    if (pureVeg) {
      lines.push(`🌿 *Pure Veg Day / சுத்த சைவ நாள்* (${vegTagLabelsEn} • ${vegTagLabelsTa})`);
    }
    lines.push('');

    MEAL_SLOTS.forEach((slotMeta) => {
      const meal = day.meals[slotMeta.key];
      if (!meal) return;
      const badge = meal.category === 'veg' ? '🟢 Veg' : '🔴 Non-Veg';
      const taPart =
        meal.nameTa.trim() && meal.nameTa.trim() !== meal.nameEn ? ` / ${meal.nameTa.trim()}` : '';
      lines.push(`${slotMeta.emoji} *${slotMeta.labelEn} (${slotMeta.labelTa}):* ${meal.nameEn}${taPart} (${badge})`);
      if (meal.noteEn.trim() || meal.noteTa.trim()) {
        const noteText =
          meal.noteTa.trim() && meal.noteTa.trim() !== meal.noteEn.trim()
            ? `${meal.noteEn.trim()} (${meal.noteTa.trim()})`
            : meal.noteEn.trim() || meal.noteTa.trim();
        lines.push(`   _${noteText}_`);
      }
    });
  }

  if (includePrepReminders) {
    const prepSourceDay = shareMode === 'tomorrow' ? day : nextDay;
    const prepLines: string[] = [];

    if (prepSourceDay) {
      MEAL_SLOTS.forEach((slotMeta) => {
        const meal = prepSourceDay.meals[slotMeta.key];
        if (!meal) return;
        const pEn = meal.nightBeforePrepEn?.trim();
        const pTa = meal.nightBeforePrepTa?.trim();
        if (!pEn && !pTa) return;

        if (language === 'en') {
          prepLines.push(`• ${pEn || pTa}`);
        } else if (language === 'ta') {
          prepLines.push(`• ${pTa || pEn}`);
        } else {
          const combined = pTa && pTa !== pEn ? `${pEn} / ${pTa}` : pEn || pTa;
          prepLines.push(`• ${combined}`);
        }
      });
    }

    if (prepLines.length > 0) {
      lines.push('');
      if (language === 'en') {
        lines.push(
          shareMode === 'tomorrow'
            ? '🌙 *Soak / Prep Tonight:*'
            : `🌙 *Soak Tonight (for Tomorrow):*`
        );
      } else if (language === 'ta') {
        lines.push('🌙 *இன்று இரவு ஊறவைக்க வேண்டியவை:*');
      } else {
        lines.push('🌙 *Soak Tonight / இன்று இரவு முன்னேற்பாடு:*');
      }
      lines.push(...prepLines);
    }
  }

  return lines.join('\n');
}

export function formatThreeDayPrepWhatsAppMessage(
  summary: ThreeDayPrepSummary,
  language: ShareLanguage
): string {
  const firstInfo = getCalendarDateInfo(summary.startDateISO);
  const lastInfo = getCalendarDateInfo(summary.endDateISO);

  const lines: string[] = [];
  if (language === 'ta') {
    lines.push(`🛒 *3 நாட்கள் மளிகை & ஊறவைக்கும் பட்டியல் (${firstInfo.formattedTa} – ${lastInfo.formattedTa})*`);
  } else if (language === 'en') {
    lines.push(`🛒 *3-Day Grocery & Prep List (${firstInfo.formattedEn} – ${lastInfo.formattedEn})*`);
  } else {
    lines.push(`🛒 *3-Day Grocery & Prep (${firstInfo.formattedEn} – ${lastInfo.formattedEn})*`);
  }

  if (summary.soakingReminders.length > 0) {
    lines.push('');
    lines.push(
      language === 'ta'
        ? '🌙 *இரவு ஊறவைக்க வேண்டியவை:*'
        : language === 'en'
          ? '🌙 *Overnight Soaking:*'
          : '🌙 *Overnight Soaking / இரவு ஊறவைக்க வேண்டியவை:*'
    );
    summary.soakingReminders.forEach((item) => {
      if (language === 'ta') {
        lines.push(`• ${item.prepNightLabelTa}: ${item.reminderTa}`);
      } else if (language === 'en') {
        lines.push(`• ${item.prepNightLabelEn}: ${item.reminderEn}`);
      } else {
        const text =
          item.reminderTa && item.reminderTa !== item.reminderEn
            ? `${item.reminderEn} / ${item.reminderTa}`
            : item.reminderEn;
        lines.push(`• ${item.prepNightLabelEn}: ${text}`);
      }
    });
  }

  const aisles: GroceryAisle[] = ['produce', 'grains_pulses', 'dairy_spices', 'protein_nonveg'];
  aisles.forEach((aisle) => {
    const items = summary.ingredientsByAisle[aisle];
    if (items.length === 0) return;
    const meta = GROCERY_AISLE_META[aisle];
    lines.push('');
    if (language === 'ta') {
      lines.push(`${meta.emoji} *${meta.labelTa}:*`);
    } else if (language === 'en') {
      lines.push(`${meta.emoji} *${meta.labelEn}:*`);
    } else {
      lines.push(`${meta.emoji} *${meta.labelEn} / ${meta.labelTa}:*`);
    }

    items.forEach((item) => {
      const freq = item.occurrences > 1 ? ` ×${item.occurrences}` : '';
      if (language === 'ta') {
        lines.push(`• ${item.nameTa}${freq}`);
      } else if (language === 'en') {
        lines.push(`• ${item.nameEn}${freq}`);
      } else {
        const ta = item.nameTa && item.nameTa !== item.nameEn ? ` / ${item.nameTa}` : '';
        lines.push(`• ${item.nameEn}${ta}${freq}`);
      }
    });
  });

  return lines.join('\n');
}

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
