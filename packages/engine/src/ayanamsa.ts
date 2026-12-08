import { centuriesTT } from "./time.js";

export type AyanamsaName = "Lahiri";

/**
 * Lahiri (Chitrapaksha) mean ayanamsa in degrees: its value at the
 * reference epoch 1956-03-21 0h TT, carried forward by the IAU 2006
 * general precession in longitude. The epoch value matches the one most
 * desktop and web Jyotish software uses (23°51'25.5" at J2000).
 */
const LAHIRI_T0_JD = 2435553.5;
const LAHIRI_T0_VALUE = 23.245524743;

/** IAU 2006 general precession in longitude, p_A (arcseconds). */
function generalPrecession(t: number): number {
  return t * (5028.796195 + t * (1.1054348 + t * (0.00007964 + t * (-0.000023857 - 0.0000000383 * t))));
}

export function ayanamsa(jdTT: number, _name: AyanamsaName = "Lahiri"): number {
  const t = centuriesTT(jdTT);
  const t0 = centuriesTT(LAHIRI_T0_JD);
  return LAHIRI_T0_VALUE + (generalPrecession(t) - generalPrecession(t0)) / 3600;
}
