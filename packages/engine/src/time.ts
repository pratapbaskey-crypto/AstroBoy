/** Julian Day of J2000.0 (2000-01-01 12:00 TT). */
export const J2000 = 2451545.0;
export const DAYS_PER_CENTURY = 36525;
export const SECONDS_PER_DAY = 86400;

/**
 * Julian Day for a proleptic Gregorian calendar date and time.
 * Works for any year (Meeus, Astronomical Algorithms, ch. 7, Gregorian only).
 */
export function julianDay(year: number, month: number, day: number, hours = 0): number {
  let y = year, m = month;
  if (m <= 2) { y -= 1; m += 12; }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524.5 + hours / 24;
}

/** Julian Day (UT) for a JavaScript Date (which is always UTC). */
export function julianDayFromDate(date: Date): number {
  return date.getTime() / 86400000 + 2440587.5;
}

/** Calendar date (UT) for a Julian Day. */
export function dateFromJulianDay(jd: number): Date {
  return new Date(Math.round((jd - 2440587.5) * 86400000));
}

/** IERS ΔT (seconds) on 1 January, 2005 to 2026. */
const DELTA_T_2005 = [64.69, 64.85, 65.15, 65.46, 65.78, 66.07, 66.32, 66.6, 66.91, 67.28, 67.64, 68.1, 68.59, 68.97, 69.22, 69.36, 69.36, 69.29, 69.2, 69.18, 69.14, 69.11];

/**
 * ΔT = TT − UT1 in seconds, from the Espenak & Meeus polynomials
 * (NASA Five Millennium Canon of Solar Eclipses, 2006), with IERS
 * values for 2005–2026.
 */
export function deltaT(jdUT: number): number {
  const y = 2000 + (jdUT - J2000) / 365.2425;
  if (y < -500) { const u = (y - 1820) / 100; return -20 + 32 * u * u; }
  if (y < 500) {
    const u = y / 100;
    return 10583.6 - 1014.41 * u + 33.78311 * u ** 2 - 5.952053 * u ** 3 - 0.1798452 * u ** 4 + 0.022174192 * u ** 5 + 0.0090316521 * u ** 6;
  }
  if (y < 1600) {
    const u = (y - 1000) / 100;
    return 1574.2 - 556.01 * u + 71.23472 * u ** 2 + 0.319781 * u ** 3 - 0.8503463 * u ** 4 - 0.005050998 * u ** 5 + 0.0083572073 * u ** 6;
  }
  if (y < 1700) { const t = y - 1600; return 120 - 0.9808 * t - 0.01532 * t ** 2 + t ** 3 / 7129; }
  if (y < 1800) { const t = y - 1700; return 8.83 + 0.1603 * t - 0.0059285 * t ** 2 + 0.00013336 * t ** 3 - t ** 4 / 1174000; }
  if (y < 1860) {
    const t = y - 1800;
    return 13.72 - 0.332447 * t + 0.0068612 * t ** 2 + 0.0041116 * t ** 3 - 0.00037436 * t ** 4 + 0.0000121272 * t ** 5 - 0.0000001699 * t ** 6 + 0.000000000875 * t ** 7;
  }
  if (y < 1900) { const t = y - 1860; return 7.62 + 0.5737 * t - 0.251754 * t ** 2 + 0.01680668 * t ** 3 - 0.0004473624 * t ** 4 + t ** 5 / 233174; }
  if (y < 1920) { const t = y - 1900; return -2.79 + 1.494119 * t - 0.0598939 * t ** 2 + 0.0061966 * t ** 3 - 0.000197 * t ** 4; }
  if (y < 1941) { const t = y - 1920; return 21.2 + 0.84493 * t - 0.0761 * t ** 2 + 0.0020936 * t ** 3; }
  if (y < 1961) { const t = y - 1950; return 29.07 + 0.407 * t - t ** 2 / 233 + t ** 3 / 2547; }
  if (y < 1986) { const t = y - 1975; return 45.45 + 1.067 * t - t ** 2 / 260 - t ** 3 / 718; }
  if (y < 2005) {
    const t = y - 2000;
    return 63.86 + 0.3345 * t - 0.060374 * t ** 2 + 0.0017275 * t ** 3 + 0.000651814 * t ** 4 + 0.00002373599 * t ** 5;
  }
  if (y < 2026) {
    // Interpolate IERS values for 1 January of each year, 2005–2026.
    const i = Math.floor(y - 2005);
    const a = DELTA_T_2005[i]!, b = DELTA_T_2005[i + 1]!;
    return a + (b - a) * (y - 2005 - i);
  }
  if (y < 2050) return 69.11 + (y - 2026) * 0.05; // Extrapolation; refresh yearly from IERS data.
  if (y < 2150) {
    // Blend from the 2050 extrapolation into the long-term parabola by 2150.
    const u = (y - 1820) / 100;
    const parabola = -20 + 32 * u * u;
    const at2050 = 69.11 + 24 * 0.05, parabola2050 = -20 + 32 * 2.3 * 2.3;
    return parabola + (at2050 - parabola2050) * (2150 - y) / 100;
  }
  const u = (y - 1820) / 100;
  return -20 + 32 * u * u;
}

/** TT Julian Day from a UT Julian Day. */
export function ttFromUT(jdUT: number): number {
  return jdUT + deltaT(jdUT) / SECONDS_PER_DAY;
}

/**
 * TDB − TT in seconds (Fairhead & Bretagnon, leading terms). Under 2 ms;
 * kept for exactness when reading JPL files, which are in TDB.
 */
export function tdbMinusTT(jdTT: number): number {
  const t = (jdTT - J2000) / DAYS_PER_CENTURY;
  const g = (357.53 + 35999.050 * t) * Math.PI / 180;
  return 0.001657 * Math.sin(g) + 0.000014 * Math.sin(2 * g);
}

/** Julian centuries of TT since J2000.0. */
export const centuriesTT = (jdTT: number): number => (jdTT - J2000) / DAYS_PER_CENTURY;
