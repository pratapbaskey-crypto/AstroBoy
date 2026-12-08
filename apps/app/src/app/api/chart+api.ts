import { computeChart, divisionalChart, localToJulianDayUT, VARGAS } from "@astroboy/engine";
import { getEphemeris } from "@/server/ephemeris";
import type { BirthDetails, ChartResponse, VargaPlacement } from "@/lib/types";

function bad(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}

export async function POST(request: Request) {
  let b: BirthDetails;
  try {
    b = await request.json();
  } catch {
    return bad("Send the birth details as JSON.");
  }
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(b.date ?? "");
  const tm = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(b.time ?? "");
  if (!dm) return bad("Date must look like 1990-05-04.");
  if (!tm) return bad("Time must look like 06:30 (24-hour).");
  const [year, month, day] = [Number(dm[1]), Number(dm[2]), Number(dm[3])];
  const [hour, minute, second] = [Number(tm[1]), Number(tm[2]), Number(tm[3] ?? 0)];
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 59) return bad("That date or time doesn't exist.");
  if (!(Math.abs(b.latitude) <= 90) || !(Math.abs(b.longitude) <= 180)) return bad("Latitude or longitude is out of range.");
  try {
    new Intl.DateTimeFormat("en", { timeZone: b.timeZone });
  } catch {
    return bad("Unknown time zone.");
  }

  let eph;
  try {
    eph = getEphemeris();
  } catch (e) {
    return bad((e as Error).message, 500);
  }

  const { jdUT, utcOffsetMinutes } = localToJulianDayUT({ year, month, day, hour, minute, second }, b.timeZone);
  const cov = eph.spk.coverage;
  if (jdUT < cov.startJd + 1 || jdUT > cov.endJd - 1) return bad("This date is outside the range of the installed ephemeris.");

  const chart = computeChart(eph, { jdUT, latitude: b.latitude, longitude: b.longitude, utcOffsetMinutes });
  const vargas: Record<string, VargaPlacement> = {};
  for (const d of VARGAS) vargas[`D${d}`] = divisionalChart(chart, d);
  const body: ChartResponse = { birth: b, jdUT, utcOffsetMinutes, chart, vargas };
  return Response.json(body);
}
