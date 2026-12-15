import React from 'react';
import { ChevronLeft, ChevronRight, Leaf, Sparkles } from 'lucide-react';
import {
  getCalendarDateInfo,
  getOrCreateDayPlan,
  isPureVegDay,
  MEAL_SLOT_ORDER,
} from '../data/calendarDays';
import { DayPlan } from '../types/planner';

interface DayStripProps {
  weekDates: string[];
  todayISO: string;
  selectedDateISO: string;
  daysByDate: Record<string, DayPlan>;
  onSelectDate: (dateISO: string) => void;
  onShiftWeek: (deltaDays: number) => void;
  onJumpToday: () => void;
  onAutoFillWeek: () => void;
}

export const DayStrip: React.FC<DayStripProps> = ({
  weekDates,
  todayISO,
  selectedDateISO,
  daysByDate,
  onSelectDate,
  onShiftWeek,
  onJumpToday,
  onAutoFillWeek,
}) => {
  const firstInfo = getCalendarDateInfo(weekDates[0]);
  const lastInfo = getCalendarDateInfo(weekDates[weekDates.length - 1]);
  const isShowingToday = weekDates.includes(todayISO);

  return (
    <section className="day-strip-section" aria-label="Weekly Calendar">
      <div className="week-toolbar">
        <div className="week-nav-group">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => onShiftWeek(-7)}
            aria-label="Previous 7 days"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="week-range-label">
            {firstInfo.monthShortEn} {firstInfo.dayOfMonth} – {lastInfo.monthShortEn}{' '}
            {lastInfo.dayOfMonth}, {lastInfo.year}
          </span>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => onShiftWeek(7)}
            aria-label="Next 7 days"
          >
            <ChevronRight size={16} />
          </button>
          {!isShowingToday && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onJumpToday}
            >
              Today
            </button>
          )}
        </div>

        <button
          type="button"
          className="btn btn-saffron btn-sm"
          onClick={onAutoFillWeek}
        >
          <Sparkles size={14} />
          Auto-Fill Week
        </button>
      </div>

      <div className="day-strip-scroll seven-grid" role="tablist" aria-label="Select a day">
        {weekDates.map((dateISO) => {
          const day = getOrCreateDayPlan(daysByDate, dateISO);
          const info = getCalendarDateInfo(dateISO);
          const pureVeg = isPureVegDay(day);
          const isActive = dateISO === selectedDateISO;
          const isToday = dateISO === todayISO;
          const filledCount = MEAL_SLOT_ORDER.filter((slot) => Boolean(day.meals[slot])).length;

          return (
            <button
              key={dateISO}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={`${info.formattedEn}, ${pureVeg ? 'Pure Veg' : 'Regular'}, ${filledCount} meals planned`}
              className={`day-pill compact ${pureVeg ? 'is-veg' : ''} ${isActive ? 'is-active' : ''}`}
              onClick={() => onSelectDate(dateISO)}
            >
              <span className="pill-weekday">
                {isToday ? 'TODAY' : info.weekdayShortEn}
              </span>
              <span className="pill-date">{info.dayOfMonth}</span>
              <span className="pill-month-ta">{info.weekdayShortTa}</span>
              <div className="pill-badge-row">
                {pureVeg && <Leaf size={11} color="#15803d" aria-hidden="true" />}
                <div className="pill-dots" aria-hidden="true">
                  {MEAL_SLOT_ORDER.map((slot) => (
                    <span
                      key={slot}
                      className={`pill-dot ${day.meals[slot] ? 'filled' : ''}`}
                    />
                  ))}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
