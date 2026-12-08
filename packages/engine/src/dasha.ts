import type { Graha } from "./names.js";

export const VIMSHOTTARI_ORDER: readonly Graha[] = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"];
export const VIMSHOTTARI_YEARS: Record<Graha, number> = {
  Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17,
};
const TOTAL_YEARS = 120;
const NAK_SPAN = 360 / 27;

export interface DashaPeriod {
  lord: Graha;
  /** Start and end as Julian Days (UT). */
  startJd: number;
  endJd: number;
  /** Sub-periods, when requested. */
  sub?: DashaPeriod[];
}

export interface DashaOptions {
  /** Days in a dasha year. 365.25 by default; 360 for the savana year. */
  yearDays?: number;
  /** How many levels to compute: 1 mahadasha, 2 antardasha, 3 pratyantar. Default 3. */
  levels?: 1 | 2 | 3;
}

function subdivide(lord: Graha, startJd: number, lengthDays: number, depth: number, maxDepth: number): DashaPeriod[] {
  const out: DashaPeriod[] = [];
  let i = VIMSHOTTARI_ORDER.indexOf(lord);
  let t = startJd;
  for (let k = 0; k < 9; k++) {
    const l = VIMSHOTTARI_ORDER[(i + k) % 9]!;
    const len = (lengthDays * VIMSHOTTARI_YEARS[l]) / TOTAL_YEARS;
    const p: DashaPeriod = { lord: l, startJd: t, endJd: t + len };
    if (depth < maxDepth) p.sub = subdivide(l, t, len, depth + 1, maxDepth);
    out.push(p);
    t += len;
  }
  return out;
}

/**
 * Vimshottari dasha from the Moon's sidereal longitude at birth.
 * The first mahadasha starts before birth by the part of the birth
 * nakshatra the Moon has already crossed.
 */
export function vimshottari(moonSiderealLon: number, birthJdUT: number, opts: DashaOptions = {}): DashaPeriod[] {
  const yearDays = opts.yearDays ?? 365.25;
  const levels = opts.levels ?? 3;
  const nak = Math.floor(moonSiderealLon / NAK_SPAN);
  const elapsed = (moonSiderealLon - nak * NAK_SPAN) / NAK_SPAN;
  const firstLord = VIMSHOTTARI_ORDER[nak % 9]!;
  const firstLen = VIMSHOTTARI_YEARS[firstLord] * yearDays;
  const start = birthJdUT - elapsed * firstLen;
  // One full 120-year cycle starting from the birth mahadasha.
  return subdivide(firstLord, start, TOTAL_YEARS * yearDays, 1, levels).map((p) => p);
}

/** The chain of running periods (mahadasha, antardasha, ...) at a given moment. */
export function runningDasha(periods: DashaPeriod[], jdUT: number): DashaPeriod[] {
  const chain: DashaPeriod[] = [];
  let level: DashaPeriod[] | undefined = periods;
  while (level) {
    const p: DashaPeriod | undefined = level.find((x) => jdUT >= x.startJd && jdUT < x.endJd);
    if (!p) break;
    chain.push(p);
    level = p.sub;
  }
  return chain;
}
