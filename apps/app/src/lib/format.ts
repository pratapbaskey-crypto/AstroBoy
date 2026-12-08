import { dateFromJulianDay } from "@astroboy/engine";

/** 23.5 → 23°30'00" */
export function dms(deg: number, withSeconds = true): string {
  const sign = deg < 0 ? "-" : "";
  let a = Math.abs(deg);
  let d = Math.floor(a);
  let m = Math.floor((a - d) * 60);
  let s = Math.round(((a - d) * 60 - m) * 60);
  if (s === 60) { s = 0; m += 1; }
  if (m === 60) { m = 0; d += 1; }
  const mm = String(m).padStart(2, "0");
  return withSeconds ? `${sign}${d}°${mm}'${String(s).padStart(2, "0")}"` : `${sign}${d}°${mm}'`;
}

/** Formats a UT Julian Day as a local date (and optionally time) in a time zone. */
export function formatJd(jdUT: number, timeZone: string, withTime = false): string {
  const opts: Intl.DateTimeFormatOptions = { timeZone, day: "2-digit", month: "short", year: "numeric" };
  if (withTime) Object.assign(opts, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return new Intl.DateTimeFormat("en-IN", opts).format(dateFromJulianDay(jdUT));
}

export const GRAHA_SHORT: Record<string, string> = {
  Sun: "Su", Moon: "Mo", Mars: "Ma", Mercury: "Me", Jupiter: "Ju", Venus: "Ve", Saturn: "Sa", Rahu: "Ra", Ketu: "Ke",
};
