import { DayPlan, MealSlotKey, MealSlotMeta, VegTagKey, VegTagMeta } from '../types/planner';
import { getAutoTamilEvents } from '../utils/tamilCalendar';

export const MEAL_SLOTS: MealSlotMeta[] = [
  { key: 'breakfast', labelEn: 'Breakfast', labelTa: 'காலை', emoji: '☀️' },
  { key: 'lunch', labelEn: 'Lunch', labelTa: 'மதியம்', emoji: '🍛' },
  { key: 'snack', labelEn: 'Snack', labelTa: 'மாலை', emoji: '🫖' },
  { key: 'dinner', labelEn: 'Dinner', labelTa: 'இரவு', emoji: '🌙' },
];

export const MEAL_SLOT_ORDER: MealSlotKey[] = ['breakfast', 'lunch', 'snack', 'dinner'];

export const VEG_TAG_META: Record<VegTagKey, VegTagMeta> = {
  sani_kilamai: { key: 'sani_kilamai', labelEn: 'Sani Kilamai', labelTa: 'சனிக்கிழமை' },
  amavasai: { key: 'amavasai', labelEn: 'Amavasai', labelTa: 'அமாவாசை' },
  shasti: { key: 'shasti', labelEn: 'Sashti', labelTa: 'சஷ்டி' },
  ekadashi: { key: 'ekadashi', labelEn: 'Ekadashi', labelTa: 'ஏகாதசி' },
  pradosham: { key: 'pradosham', labelEn: 'Pradosham', labelTa: 'பிரதோஷம்' },
  custom_veg: { key: 'custom_veg', labelEn: 'Custom Veg', labelTa: 'தனி சைவம்' },
};

const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const WEEKDAYS_TA = ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'] as const;
const WEEKDAYS_SHORT_TA = ['ஞாயி', 'திங்', 'செவ்', 'புத', 'வியா', 'வெள்', 'சனி'] as const;
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
const MONTHS_TA = [
  'ஜனவரி',
  'பிப்ரவரி',
  'மார்ச்',
  'ஏப்ரல்',
  'மே',
  'ஜூன்',
  'ஜூலை',
  'ஆகஸ்ட்',
  'செப்டம்பர்',
  'அக்டோபர்',
  'நவம்பர்',
  'டிசம்பர்',
] as const;

export interface CalendarDateInfo {
  dateISO: string;
  year: number;
  dayOfMonth: number;
  monthShortEn: string;
  monthTa: string;
  weekdayIndex: number;
  weekdayShortEn: string;
  weekdayTa: string;
  weekdayShortTa: string;
  isSaturday: boolean;
  formattedEn: string; // e.g., "Tue, Dec 15"
  formattedTa: string; // e.g., "செவ்வாய், டிசம்பர் 15"
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODateUTC(dateISO: string): Date {
  const [year, month, day] = dateISO.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function formatISODateUTC(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(dateISO: string, deltaDays: number): string {
  const dt = parseISODateUTC(dateISO);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return formatISODateUTC(dt);
}

export function getWindowDateISOs(startDateISO: string, count = 7): string[] {
  return Array.from({ length: count }, (_, idx) => addDaysISO(startDateISO, idx));
}

export function getCalendarDateInfo(dateISO: string): CalendarDateInfo {
  const date = parseISODateUTC(dateISO);
  const year = date.getUTCFullYear();
  const weekdayIndex = date.getUTCDay();
  const monthIdx = date.getUTCMonth();
  const dayOfMonth = date.getUTCDate();
  const monthShortEn = MONTHS_EN[monthIdx];
  const monthTa = MONTHS_TA[monthIdx];
  const weekdayShortEn = WEEKDAYS_EN[weekdayIndex];
  const weekdayTa = WEEKDAYS_TA[weekdayIndex];
  const weekdayShortTa = WEEKDAYS_SHORT_TA[weekdayIndex];

  return {
    dateISO,
    year,
    dayOfMonth,
    monthShortEn,
    monthTa,
    weekdayIndex,
    weekdayShortEn,
    weekdayTa,
    weekdayShortTa,
    isSaturday: weekdayIndex === 6,
    formattedEn: `${weekdayShortEn}, ${monthShortEn} ${dayOfMonth}`,
    formattedTa: `${weekdayTa}, ${monthTa} ${dayOfMonth}`,
  };
}

export function getEffectiveVegTags(day: DayPlan): VegTagKey[] {
  const autoEvents = getAutoTamilEvents(day.dateISO);
  const tags: VegTagKey[] = [...autoEvents];
  if (day.customVeg) {
    tags.push('custom_veg');
  }
  return tags;
}

export function isPureVegDay(day: DayPlan): boolean {
  return getEffectiveVegTags(day).length > 0;
}

export function getVegTagMeta(tag: VegTagKey): VegTagMeta {
  return VEG_TAG_META[tag];
}

export function getOrCreateDayPlan(
  daysByDate: Record<string, DayPlan>,
  dateISO: string
): DayPlan {
  return (
    daysByDate[dateISO] ?? {
      dateISO,
      meals: {},
    }
  );
}
