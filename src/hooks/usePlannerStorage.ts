import { useCallback, useEffect, useState } from 'react';
import { getTodayISO } from '../data/calendarDays';
import { DayPlan, Dish, ShareLanguage } from '../types/planner';

const STORAGE_KEY = 'amma_diet_planner_v2';

interface StoredPlannerState {
  daysByDate: Record<string, DayPlan>;
  customDishes: Dish[];
  checkedPrepKeys: string[];
  preferredLanguage: ShareLanguage;
}

function loadInitialState(): StoredPlannerState {
  if (typeof window === 'undefined') {
    return {
      daysByDate: {},
      customDishes: [],
      checkedPrepKeys: [],
      preferredLanguage: 'bilingual',
    };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        daysByDate: {},
        customDishes: [],
        checkedPrepKeys: [],
        preferredLanguage: 'bilingual',
      };
    }
    const parsed = JSON.parse(raw) as Partial<StoredPlannerState>;
    return {
      daysByDate:
        parsed.daysByDate && typeof parsed.daysByDate === 'object'
          ? parsed.daysByDate
          : {},
      customDishes: Array.isArray(parsed.customDishes) ? parsed.customDishes : [],
      checkedPrepKeys: Array.isArray(parsed.checkedPrepKeys) ? parsed.checkedPrepKeys : [],
      preferredLanguage:
        parsed.preferredLanguage === 'en' ||
        parsed.preferredLanguage === 'ta' ||
        parsed.preferredLanguage === 'bilingual'
          ? parsed.preferredLanguage
          : 'bilingual',
    };
  } catch {
    return {
      daysByDate: {},
      customDishes: [],
      checkedPrepKeys: [],
      preferredLanguage: 'bilingual',
    };
  }
}

export function usePlannerStorage() {
  const [initial] = useState<StoredPlannerState>(() => loadInitialState());
  const [todayISO] = useState<string>(() => getTodayISO());
  const [weekStartISO, setWeekStartISO] = useState<string>(todayISO);
  const [selectedDateISO, setSelectedDateISO] = useState<string>(todayISO);

  const [daysByDate, setDaysByDate] = useState<Record<string, DayPlan>>(
    initial.daysByDate
  );
  const [customDishes, setCustomDishes] = useState<Dish[]>(initial.customDishes);
  const [checkedPrepKeys, setCheckedPrepKeys] = useState<string[]>(
    initial.checkedPrepKeys
  );
  const [preferredLanguage, setPreferredLanguage] = useState<ShareLanguage>(
    initial.preferredLanguage
  );
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);

  useEffect(() => {
    try {
      const payload: StoredPlannerState = {
        daysByDate,
        customDishes,
        checkedPrepKeys,
        preferredLanguage,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      setLastSavedAt(new Date());
    } catch {
      // Ignore storage errors
    }
  }, [daysByDate, customDishes, checkedPrepKeys, preferredLanguage]);

  const togglePrepChecked = useCallback((key: string) => {
    setCheckedPrepKeys((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  }, []);

  return {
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
  };
}
