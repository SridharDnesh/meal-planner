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
    const tag = shareMode === 'tomorrow' ? 'Tomorrow' : 'Today';
    const vegBadge = pureVeg ? `  •  🌿 Pure Veg (${vegTagLabelsEn})` : '';
    lines.push(`*${tag} — ${info.formattedEn}*${vegBadge}`);
    lines.push('');

    MEAL_SLOTS.forEach((slotMeta) => {
      const meal = day.meals[slotMeta.key];
      if (!meal) return;
      lines.push(`${slotMeta.emoji} *${slotMeta.labelEn}*`);
      lines.push(`• ${meal.nameEn}`);
      if (meal.noteEn.trim()) {
        lines.push(`  ↳ _${meal.noteEn.trim()}_`);
      }
      lines.push('');
    });
  } else if (language === 'ta') {
    const tag = shareMode === 'tomorrow' ? 'நாளை' : 'இன்று';
    const vegBadge = pureVeg ? `  •  🌿 சுத்த சைவம் (${vegTagLabelsTa})` : '';
    lines.push(`*${tag} — ${info.formattedTa}*${vegBadge}`);
    lines.push('');

    MEAL_SLOTS.forEach((slotMeta) => {
      const meal = day.meals[slotMeta.key];
      if (!meal) return;
      const dishTitle = meal.nameTa.trim() || meal.nameEn;
      const note = meal.noteTa.trim() || meal.noteEn.trim();
      lines.push(`${slotMeta.emoji} *${slotMeta.labelTa}*`);
      lines.push(`• ${dishTitle}`);
      if (note) {
        lines.push(`  ↳ _${note}_`);
      }
      lines.push('');
    });
  } else {
    // Bilingual: stacked cleanly so neither English nor Tamil wraps into a messy line
    const tag = shareMode === 'tomorrow' ? 'Tomorrow / நாளை' : 'Menu / உணவு';
    lines.push(`*${tag} — ${info.formattedEn}* (${info.weekdayTa})`);
    if (pureVeg) {
      lines.push(`🌿 *Pure Veg / சுத்த சைவம்* (${vegTagLabelsEn})`);
    }
    lines.push('');

    MEAL_SLOTS.forEach((slotMeta) => {
      const meal = day.meals[slotMeta.key];
      if (!meal) return;
      lines.push(`${slotMeta.emoji} *${slotMeta.labelEn} / ${slotMeta.labelTa}*`);
      lines.push(`• ${meal.nameEn}`);
      if (meal.nameTa.trim() && meal.nameTa.trim() !== meal.nameEn) {
        lines.push(`• ${meal.nameTa.trim()}`);
      }
      const noteText = meal.noteTa.trim() || meal.noteEn.trim();
      if (noteText) {
        lines.push(`  ↳ _${meal.noteEn.trim() || noteText}_`);
      }
      lines.push('');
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
          prepLines.push(`• ${pEn || pTa}`);
          if (pTa && pTa !== pEn) {
            prepLines.push(`  ${pTa}`);
          }
        }
      });
    }

    if (prepLines.length > 0) {
      if (language === 'en') {
        lines.push('⏰ *Soak Tonight (for Tomorrow)*');
      } else if (language === 'ta') {
        lines.push('⏰ *இன்று இரவு ஊறவைக்க வேண்டியவை*');
      } else {
        lines.push('⏰ *Soak Tonight / இன்று இரவு ஊறவைக்க*');
      }
      lines.push(...prepLines);
    }
  }

  return lines.join('\n').trimEnd();
}

export function formatThreeDayPrepWhatsAppMessage(
  summary: ThreeDayPrepSummary,
  language: ShareLanguage
): string {
  const firstInfo = getCalendarDateInfo(summary.startDateISO);
  const lastInfo = getCalendarDateInfo(summary.endDateISO);

  const lines: string[] = [];
  if (language === 'ta') {
    lines.push(`*3 நாட்கள் மளிகை பட்டியல்* (${firstInfo.formattedTa} – ${lastInfo.formattedTa})`);
  } else if (language === 'en') {
    lines.push(`*3-Day Groceries & Prep* (${firstInfo.formattedEn} – ${lastInfo.formattedEn})`);
  } else {
    lines.push(`*3-Day Groceries / மளிகை பட்டியல்* (${firstInfo.formattedEn} – ${lastInfo.formattedEn})`);
  }

  if (summary.soakingReminders.length > 0) {
    lines.push('');
    lines.push(
      language === 'ta'
        ? '⏰ *இரவு ஊறவைக்க*'
        : language === 'en'
          ? '⏰ *Overnight Soaking*'
          : '⏰ *Overnight Soaking / இரவு ஊறவைக்க*'
    );
    summary.soakingReminders.forEach((item) => {
      if (language === 'ta') {
        lines.push(`• ${item.reminderTa}`);
      } else {
        lines.push(`• ${item.reminderEn}`);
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
      lines.push(`${meta.emoji} *${meta.labelTa}*`);
    } else if (language === 'en') {
      lines.push(`${meta.emoji} *${meta.labelEn}*`);
    } else {
      lines.push(`${meta.emoji} *${meta.labelEn} / ${meta.labelTa}*`);
    }

    items.forEach((item) => {
      const freq = item.occurrences > 1 ? ` (×${item.occurrences})` : '';
      if (language === 'ta') {
        lines.push(`• ${item.nameTa}${freq}`);
      } else if (language === 'en') {
        lines.push(`• ${item.nameEn}${freq}`);
      } else {
        lines.push(`• ${item.nameEn}${freq}`);
      }
    });
  });

  return lines.join('\n').trimEnd();
}

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
