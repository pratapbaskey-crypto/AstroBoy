import { norm360 } from "./math.js";
import { TITHIS, YOGAS, MOVABLE_KARANAS, NAKSHATRAS, VARAS } from "./names.js";

export interface Panchang {
  tithi: { number: number; name: string; paksha: "Shukla" | "Krishna"; fractionLeft: number };
  nakshatra: { number: number; name: string; pada: number; fractionLeft: number };
  yoga: { number: number; name: string; fractionLeft: number };
  karana: { number: number; name: string };
  vara: { number: number; name: string };
}

export function karanaName(k: number): string {
  // k = 0..59, the half-tithi count from the new moon.
  if (k === 0) return "Kimstughna";
  if (k === 57) return "Shakuni";
  if (k === 58) return "Chatushpada";
  if (k === 59) return "Naga";
  return MOVABLE_KARANAS[(k - 1) % 7]!;
}

/**
 * Panchang elements from sidereal Sun and Moon longitudes (degrees).
 * `weekday` is the day of the week at the most recent local sunrise (0 = Sunday).
 */
export function panchang(sunSid: number, moonSid: number, weekday: number): Panchang {
  const elong = norm360(moonSid - sunSid);
  const tithiIdx = Math.floor(elong / 12);
  const paksha = tithiIdx < 15 ? "Shukla" : "Krishna";
  const tithiName = tithiIdx === 14 ? "Purnima" : tithiIdx === 29 ? "Amavasya" : TITHIS[tithiIdx % 15]!;
  const nakSpan = 360 / 27;
  const nakIdx = Math.floor(moonSid / nakSpan);
  const inNak = moonSid - nakIdx * nakSpan;
  const ysum = norm360(sunSid + moonSid);
  const yogaIdx = Math.floor(ysum / nakSpan);
  const k = Math.floor(elong / 6);
  return {
    tithi: { number: tithiIdx + 1, name: tithiName, paksha, fractionLeft: 1 - (elong - tithiIdx * 12) / 12 },
    nakshatra: { number: nakIdx + 1, name: NAKSHATRAS[nakIdx]!, pada: Math.floor(inNak / (nakSpan / 4)) + 1, fractionLeft: 1 - inNak / nakSpan },
    yoga: { number: yogaIdx + 1, name: YOGAS[yogaIdx]!, fractionLeft: 1 - (ysum - yogaIdx * nakSpan) / nakSpan },
    karana: { number: k + 1, name: karanaName(k) },
    vara: { number: weekday + 1, name: VARAS[weekday]! },
  };
}
