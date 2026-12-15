/**
 * Astronomical Tamil Panchangam helper using Jean Meeus solar & lunar ecliptic
 * longitudes to detect Amavasai, Ekadashi, Pradosham, Valarpirai Sashti, and
 * Sani Kilamai for any calendar date (evaluated in IST, UTC+05:30).
 */

export type AutoTamilEventKey =
  | 'sani_kilamai'
  | 'amavasai'
  | 'ekadashi'
  | 'pradosham'
  | 'shasti';

export interface TamilDayCalendarInfo {
  dateISO: string;
  autoEvents: AutoTamilEventKey[];
  isSaturday: boolean;
}

const DEG2RAD = Math.PI / 180;

function normalizeDeg(deg: number): number {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

/** Julian Day for a UTC timestamp (ms since Unix epoch). */
function toJulianDay(utcMs: number): number {
  return utcMs / 86400000 + 2440587.5;
}

/**
 * Returns Moon-Sun ecliptic elongation in degrees [0, 360) at a given UTC timestamp.
 * Uses Meeus truncated periodic terms (~0.1-0.3 deg accuracy, sufficient for Panchangam tithis).
 */
export function getMoonSunElongationDeg(utcMs: number): number {
  const jd = toJulianDay(utcMs);
  const T = (jd - 2451545.0) / 36525.0;

  // Sun's mean longitude (L0) & mean anomaly (M)
  const L0 = normalizeDeg(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
  const M = normalizeDeg(357.52911 + 35999.05029 * T - 0.0001537 * T * T);
  const C =
    (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M * DEG2RAD) +
    (0.019993 - 0.000101 * T) * Math.sin(2 * M * DEG2RAD) +
    0.000289 * Math.sin(3 * M * DEG2RAD);
  const sunLon = normalizeDeg(L0 + C);

  // Moon's mean longitude (Lp), mean elongation (D), mean anomaly (Mp), argument of latitude (F)
  const Lp = normalizeDeg(
    218.3164477 +
      481267.88123421 * T -
      0.0015786 * T * T +
      (T * T * T) / 538841 -
      (T * T * T * T) / 65194000
  );
  const D = normalizeDeg(
    297.8501921 +
      445267.1114034 * T -
      0.0018819 * T * T +
      (T * T * T) / 545868 -
      (T * T * T * T) / 113065000
  );
  const Mp = normalizeDeg(
    134.9633964 +
      477198.8675055 * T +
      0.0087414 * T * T +
      (T * T * T) / 69699 -
      (T * T * T * T) / 14712000
  );
  const F = normalizeDeg(
    93.272095 +
      483202.0175233 * T -
      0.0036539 * T * T -
      (T * T * T) / 3526000 +
      (T * T * T * T) / 863310000
  );

  // Principal Moon longitude perturbations (Meeus Ch. 47)
  const dLon =
    6.288774 * Math.sin(Mp * DEG2RAD) +
    1.274027 * Math.sin((2 * D - Mp) * DEG2RAD) +
    0.658314 * Math.sin(2 * D * DEG2RAD) +
    0.213618 * Math.sin(2 * Mp * DEG2RAD) -
    0.185116 * Math.sin(M * DEG2RAD) -
    0.114332 * Math.sin(2 * F * DEG2RAD) +
    0.058793 * Math.sin((2 * D - 2 * Mp) * DEG2RAD) +
    0.057066 * Math.sin((2 * D - M - Mp) * DEG2RAD) +
    0.053322 * Math.sin((2 * D + Mp) * DEG2RAD) +
    0.045758 * Math.sin((2 * D - M) * DEG2RAD) -
    0.040923 * Math.sin((M - Mp) * DEG2RAD) -
    0.03472 * Math.sin(D * DEG2RAD) -
    0.030383 * Math.sin((M + Mp) * DEG2RAD) +
    0.015327 * Math.sin((2 * D - 2 * F) * DEG2RAD) -
    0.012528 * Math.sin((Mp + 2 * F) * DEG2RAD) +
    0.01098 * Math.sin((Mp - 2 * F) * DEG2RAD);

  const moonLon = normalizeDeg(Lp + dLon);
  return normalizeDeg(moonLon - sunLon);
}

/**
 * Returns 1-based Tithi number (1..30) at a given UTC timestamp.
 * 1..15 = Shukla Paksha (Valarpirai), 16..30 = Krishna Paksha (Theipirai), 30 = Amavasai.
 */
export function getTithiAtUtc(utcMs: number): number {
  const elong = getMoonSunElongationDeg(utcMs);
  return Math.floor(elong / 12) + 1;
}

/** Converts YYYY-MM-DD + IST hour/minute to UTC milliseconds. */
function istToUtcMs(dateISO: string, hourIST: number, minuteIST: number): number {
  const [y, m, d] = dateISO.split('-').map(Number);
  // IST = UTC + 5h30m
  return Date.UTC(y, m - 1, d, hourIST - 5, minuteIST - 30, 0, 0);
}

/**
 * Computes automatic Tamil Calendar auspicious/pure-veg occasions for any dateISO (YYYY-MM-DD).
 * - Sani Kilamai: Every Saturday
 * - Ekadashi: Tithi 11 or 26 prevailing at Sunrise (~6:15 AM IST)
 * - Sashti (Valarpirai): Tithi 6 prevailing at Midday/Afternoon (~12:30 PM IST) or Sunrise
 * - Pradosham: Tithi 13 or 28 prevailing at Sunset / Pradosha Kaalam (~6:00 PM IST)
 * - Amavasai: Tithi 30 prevailing at Midday/Aparahna (~1:30 PM IST) or Sunset (~6:00 PM IST)
 */
export function getAutoTamilEvents(dateISO: string): AutoTamilEventKey[] {
  const [y, m, d] = dateISO.split('-').map(Number);
  const utcMidday = Date.UTC(y, m - 1, d);
  const weekday = new Date(utcMidday).getUTCDay();
  const events: AutoTamilEventKey[] = [];

  if (weekday === 6) {
    events.push('sani_kilamai');
  }

  const sunriseTithi = getTithiAtUtc(istToUtcMs(dateISO, 6, 15));
  const noonTithi = getTithiAtUtc(istToUtcMs(dateISO, 12, 30));
  const sunsetTithi = getTithiAtUtc(istToUtcMs(dateISO, 18, 0));

  // Amavasai (30): check noon/afternoon or sunset
  if (noonTithi === 30 || sunsetTithi === 30) {
    events.push('amavasai');
  }

  // Ekadashi (11 = Shukla, 26 = Krishna): Sunrise-based (Smartha / Tamil Panchangam)
  if (sunriseTithi === 11 || sunriseTithi === 26) {
    events.push('ekadashi');
  }

  // Valarpirai Sashti (6): Shukla Shasti prevailing at sunrise or midday
  if (sunriseTithi === 6 || noonTithi === 6) {
    events.push('shasti');
  }

  // Pradosham (13 = Shukla Trayodashi, 28 = Krishna Trayodashi): Sunset (Pradosha kaalam)
  if (sunsetTithi === 13 || sunsetTithi === 28) {
    events.push('pradosham');
  }

  return events;
}
