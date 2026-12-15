import React, { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, MessageCircle, X } from 'lucide-react';
import { getCalendarDateInfo } from '../data/calendarDays';
import { DayPlan, ShareLanguage } from '../types/planner';
import {
  buildWhatsAppUrl,
  formatDayWhatsAppMessage,
  ShareMode,
} from '../utils/whatsappFormatter';

interface WhatsAppShareModalProps {
  day: DayPlan;
  nextDay: DayPlan;
  initialMode?: ShareMode;
  language: ShareLanguage;
  onChangeLanguage: (lang: ShareLanguage) => void;
  onClose: () => void;
}

export const WhatsAppShareModal: React.FC<WhatsAppShareModalProps> = ({
  day,
  nextDay,
  initialMode = 'selected',
  language,
  onChangeLanguage,
  onClose,
}) => {
  const [shareMode, setShareMode] = useState<ShareMode>(initialMode);
  const [includePrepReminders, setIncludePrepReminders] = useState(true);
  const [copied, setCopied] = useState(false);

  const targetDay = shareMode === 'tomorrow' ? nextDay : day;
  const targetFollowingDay = shareMode === 'tomorrow' ? undefined : nextDay;

  const message = useMemo(
    () =>
      formatDayWhatsAppMessage({
        day: targetDay,
        nextDay: targetFollowingDay,
        language,
        shareMode,
        includePrepReminders,
      }),
    [targetDay, targetFollowingDay, language, shareMode, includePrepReminders]
  );

  const dayInfo = getCalendarDateInfo(day.dateISO);
  const nextInfo = getCalendarDateInfo(nextDay.dateISO);
  const targetInfo = getCalendarDateInfo(targetDay.dateISO);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
    } catch {
      const el = document.createElement('textarea');
      el.value = message;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Send menu to Amma on WhatsApp"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-sheet">
        <div className="modal-header">
          <h3>
            <MessageCircle
              size={18}
              style={{ verticalAlign: 'text-bottom', marginRight: '6px', color: '#16a34a' }}
            />
            Send to Amma • {targetInfo.formattedEn}
          </h3>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close share dialog"
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          <div className="segmented-control">
            <button
              type="button"
              className={`segmented-btn ${shareMode === 'selected' ? 'active' : ''}`}
              onClick={() => setShareMode('selected')}
            >
              {dayInfo.formattedEn}
            </button>
            <button
              type="button"
              className={`segmented-btn ${shareMode === 'tomorrow' ? 'active' : ''}`}
              onClick={() => setShareMode('tomorrow')}
            >
              Next Day ({nextInfo.monthShortEn} {nextInfo.dayOfMonth})
            </button>
          </div>

          <div className="segmented-control">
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

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={includePrepReminders}
              onChange={(e) => setIncludePrepReminders(e.target.checked)}
            />
            <span>Include Night-Before Soaking / Prep Reminders</span>
          </label>

          <div className="wa-preview-box" data-testid="whatsapp-preview">
            {message}
          </div>

          <div className="modal-actions-row">
            <button type="button" className="btn btn-outline" onClick={handleCopy}>
              {copied ? <Check size={18} color="#15803d" /> : <Copy size={18} />}
              {copied ? 'Copied!' : 'Copy'}
            </button>
            <a
              href={buildWhatsAppUrl(message)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp"
            >
              <ExternalLink size={18} />
              WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
