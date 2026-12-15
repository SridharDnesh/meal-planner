import React, { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, Moon, ShoppingBasket } from 'lucide-react';
import { getCalendarDateInfo, MEAL_SLOTS } from '../data/calendarDays';
import { GROCERY_AISLE_META } from '../data/dishBank';
import { DayPlan, GroceryAisle, ShareLanguage } from '../types/planner';
import { aggregateThreeDayPrep } from '../utils/plannerLogic';
import {
  buildWhatsAppUrl,
  formatThreeDayPrepWhatsAppMessage,
} from '../utils/whatsappFormatter';

interface ThreeDayPrepViewProps {
  daysByDate: Record<string, DayPlan>;
  startDateISO: string;
  checkedKeys: string[];
  onToggleChecked: (key: string) => void;
  language: ShareLanguage;
  onChangeLanguage: (lang: ShareLanguage) => void;
}

const AISLE_ORDER: GroceryAisle[] = [
  'produce',
  'grains_pulses',
  'dairy_spices',
  'protein_nonveg',
];

export const ThreeDayPrepView: React.FC<ThreeDayPrepViewProps> = ({
  daysByDate,
  startDateISO,
  checkedKeys,
  onToggleChecked,
  language,
  onChangeLanguage,
}) => {
  const [copied, setCopied] = useState(false);

  const summary = useMemo(
    () => aggregateThreeDayPrep(daysByDate, startDateISO),
    [daysByDate, startDateISO]
  );

  const whatsappListText = useMemo(
    () => formatThreeDayPrepWhatsAppMessage(summary, language),
    [summary, language]
  );

  const handleCopyList = async () => {
    try {
      await navigator.clipboard.writeText(whatsappListText);
    } catch {
      const el = document.createElement('textarea');
      el.value = whatsappListText;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const firstInfo = getCalendarDateInfo(summary.startDateISO);
  const lastInfo = getCalendarDateInfo(summary.endDateISO);

  return (
    <div className="prep-view">
      <section className="prep-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0 }}>
              🛒 Next 3 Days Prep &amp; Groceries
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
              {firstInfo.formattedEn} – {lastInfo.formattedEn} • {summary.totalPlannedMeals} meals
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleCopyList}
              disabled={summary.totalPlannedMeals === 0}
            >
              {copied ? <Check size={15} color="#15803d" /> : <Copy size={15} />}
              {copied ? 'Copied!' : 'Copy'}
            </button>
            <a
              href={buildWhatsAppUrl(whatsappListText)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp btn-sm"
            >
              <ExternalLink size={15} />
              WhatsApp
            </a>
          </div>
        </div>

        <div className="segmented-control" style={{ maxWidth: '300px', marginTop: '12px' }}>
          <button
            type="button"
            className={`segmented-btn ${language === 'en' ? 'active' : ''}`}
            onClick={() => onChangeLanguage('en')}
          >
            English
          </button>
          <button
            type="button"
            className={`segmented-btn ${language === 'ta' ? 'active' : ''}`}
            onClick={() => onChangeLanguage('ta')}
          >
            தமிழ்
          </button>
          <button
            type="button"
            className={`segmented-btn ${language === 'bilingual' ? 'active' : ''}`}
            onClick={() => onChangeLanguage('bilingual')}
          >
            Bilingual
          </button>
        </div>
      </section>

      <section className="prep-card">
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1.02rem' }}>
          <Moon size={17} color="#b45309" />
          Overnight Soaking &amp; Prep
        </h3>

        {summary.soakingReminders.length === 0 ? (
          <div className="empty-state" style={{ padding: '12px 6px' }}>
            No overnight soaking tasks for the next 3 days.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {summary.soakingReminders.map((item) => {
              const checked = checkedKeys.includes(item.key);
              const slotMeta = MEAL_SLOTS.find((s) => s.key === item.slot);
              return (
                <label
                  key={item.key}
                  className={`checklist-item ${checked ? 'checked' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleChecked(item.key)}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#92400e' }}>
                      {item.prepNightLabelEn} • {slotMeta?.labelEn}
                    </div>
                    <div style={{ fontWeight: 700 }}>{item.reminderEn}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      For: {item.dishNameEn}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        )}
      </section>

      <section className="prep-card">
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1.02rem' }}>
          <ShoppingBasket size={17} color="#15803d" />
          Groceries Needed
        </h3>

        {summary.totalPlannedMeals === 0 ? (
          <div className="empty-state">
            Plan meals (or tap <strong>Auto-Fill Week</strong>) to see your 3-day grocery list.
          </div>
        ) : (
          AISLE_ORDER.map((aisle) => {
            const items = summary.ingredientsByAisle[aisle];
            if (items.length === 0) return null;
            const meta = GROCERY_AISLE_META[aisle];

            return (
              <div key={aisle} className="aisle-section">
                <h4 className="aisle-title">
                  <span>{meta.emoji}</span>
                  <span>
                    {meta.labelEn} ({meta.labelTa})
                  </span>
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                  {items.map((ing) => {
                    const checkKey = `ing-${summary.startDateISO}-${ing.key}`;
                    const checked = checkedKeys.includes(checkKey);
                    return (
                      <label
                        key={ing.key}
                        className={`checklist-item ${checked ? 'checked' : ''}`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onToggleChecked(checkKey)}
                        />
                        <div
                          style={{
                            flex: 1,
                            display: 'flex',
                            justifyContent: 'space-between',
                            gap: '8px',
                            flexWrap: 'wrap',
                          }}
                        >
                          <span style={{ fontWeight: 600 }}>
                            {ing.nameEn}{' '}
                            {ing.nameTa !== ing.nameEn && (
                              <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
                                • {ing.nameTa}
                              </span>
                            )}
                          </span>
                          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent)' }}>
                            {ing.occurrences > 1 ? `${ing.occurrences}× • ` : ''}
                            {ing.dateLabels.join(', ')}
                          </span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </section>
    </div>
  );
};
