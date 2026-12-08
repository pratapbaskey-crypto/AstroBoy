import { julianDay } from "./time.js";

/**
 * UTC offset (minutes) of an IANA time zone at a given UTC instant, using
 * the platform's time zone database (includes India's 1942–45 war time).
 */
export function utcOffsetMinutes(timeZone: string, utcMillis: number): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(new Date(utcMillis));
  const get = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return Math.round((asUtc - Math.floor(utcMillis / 1000) * 1000) / 60000);
}

export interface LocalTime {
  year: number; month: number; day: number; hour: number; minute: number; second?: number;
}

/** Converts a local civil time in an IANA zone to a UT Julian Day and the offset used. */
export function localToJulianDayUT(local: LocalTime, timeZone: string): { jdUT: number; utcOffsetMinutes: number } {
  const naive = Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute, local.second ?? 0);
  // Two passes settle the offset, including across offset changes.
  let offset = utcOffsetMinutes(timeZone, naive);
  offset = utcOffsetMinutes(timeZone, naive - offset * 60000);
  const hours = local.hour + local.minute / 60 + (local.second ?? 0) / 3600 - offset / 60;
  return { jdUT: julianDay(local.year, local.month, local.day, hours), utcOffsetMinutes: offset };
}
