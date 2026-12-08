import { DEG, norm360, angleDiff, apply, rotX, type Vec3 } from "./math.js";
import { Ephemeris, meanNode, type Body } from "./ephemeris.js";
import { frames, greenwichApparentSiderealTime, type FrameSet } from "./frames.js";
import { ayanamsa as lahiri } from "./ayanamsa.js";
import { centuriesTT, ttFromUT } from "./time.js";
import { GRAHAS, NAKSHATRAS, SIGNS, SIGN_LORDS, type Graha } from "./names.js";
import { vargaSign, type Varga } from "./vargas.js";
import { vimshottari, type DashaPeriod, type DashaOptions } from "./dasha.js";
import { panchang, type Panchang } from "./panchang.js";

export interface BirthInput {
  /** Birth moment as a UT Julian Day (see localToJulianDayUT). */
  jdUT: number;
  /** Geographic latitude, north positive (degrees). */
  latitude: number;
  /** Geographic longitude, east positive (degrees). */
  longitude: number;
  /** Offset of local civil time from UTC at birth, in minutes (IST = 330). */
  utcOffsetMinutes: number;
}

export interface ChartOptions {
  node?: "mean" | "true";
  dasha?: DashaOptions;
}

export interface GrahaPosition {
  graha: Graha;
  /** Sidereal longitude (degrees). */
  longitude: number;
  latitude: number;
  /** Degrees per day; negative = retrograde. */
  speed: number;
  sign: number;
  signName: string;
  signLord: Graha;
  degreeInSign: number;
  nakshatra: number;
  nakshatraName: string;
  nakshatraLord: Graha;
  pada: number;
  /** Whole-sign house from the lagna, 1–12. */
  house: number;
  retrograde: boolean;
  combust: boolean;
}

export interface Chart {
  /** True ayanamsa (mean Lahiri value plus nutation in longitude), degrees. */
  ayanamsa: number;
  lagna: { longitude: number; sign: number; signName: string; degreeInSign: number; nakshatraName: string; pada: number };
  grahas: GrahaPosition[];
  panchang: Panchang;
  sunriseJdUT: number | null;
  dasha: DashaPeriod[];
}

const NAK_SPAN = 360 / 27;
const NAK_LORDS: readonly Graha[] = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"];

/** Combustion orbs from the Sun (degrees); the second value applies when retrograde. */
const COMBUST_ORB: Partial<Record<Graha, [number, number]>> = {
  Moon: [12, 12], Mars: [17, 17], Mercury: [14, 12], Jupiter: [11, 11], Venus: [10, 8], Saturn: [15, 15],
};

/** Tropical ascendant (degrees) on the true equinox of date. */
export function tropicalAscendant(jdUT: number, latitude: number, longitude: number, f: FrameSet, t: number): number {
  const lst = greenwichApparentSiderealTime(jdUT, t, f.dpsi, f.meanObliquity) + longitude * DEG;
  const eps = f.trueObliquity;
  const asc = Math.atan2(Math.cos(lst), -(Math.sin(lst) * Math.cos(eps) + Math.tan(latitude * DEG) * Math.sin(eps)));
  return norm360(asc / DEG);
}

/** Altitude of the Sun's centre (degrees) at a UT moment. */
function sunAltitude(eph: Ephemeris, jdUT: number, latitude: number, longitude: number): number {
  const jdTT = ttFromUT(jdUT);
  const t = centuriesTT(jdTT);
  const f = frames(t);
  const p = eph.position("Sun", jdTT, f);
  const lon = p.longitude * DEG, lat = p.latitude * DEG;
  const ecl: Vec3 = [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
  const eq = apply(rotX(-f.trueObliquity), ecl);
  const ra = Math.atan2(eq[1], eq[0]);
  const dec = Math.asin(eq[2]);
  const ha = greenwichApparentSiderealTime(jdUT, t, f.dpsi, f.meanObliquity) + longitude * DEG - ra;
  const phi = latitude * DEG;
  return Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(ha)) / DEG;
}

/**
 * Sunrise (UT Julian Day) on the local civil date that starts at
 * `localMidnightJdUT`. Uses the upper limb with standard refraction
 * (altitude −0.8333°). Returns null where the Sun does not rise.
 */
export function sunrise(eph: Ephemeris, localMidnightJdUT: number, latitude: number, longitude: number): number | null {
  const target = -0.8333;
  const step = 1 / 24;
  let a = localMidnightJdUT;
  let ha = sunAltitude(eph, a, latitude, longitude) - target;
  for (let i = 1; i <= 24; i++) {
    const b = localMidnightJdUT + i * step;
    const hb = sunAltitude(eph, b, latitude, longitude) - target;
    if (ha < 0 && hb >= 0) {
      let lo = a, hi = b;
      for (let k = 0; k < 30; k++) {
        const mid = (lo + hi) / 2;
        if (sunAltitude(eph, mid, latitude, longitude) - target < 0) lo = mid; else hi = mid;
      }
      return (lo + hi) / 2;
    }
    a = b; ha = hb;
  }
  return null;
}

function nakshatraOf(lon: number) {
  const n = Math.floor(lon / NAK_SPAN);
  return { index: n, name: NAKSHATRAS[n]!, lord: NAK_LORDS[n % 9]!, pada: Math.floor((lon - n * NAK_SPAN) / (NAK_SPAN / 4)) + 1 };
}

const BODY: Record<Exclude<Graha, "Rahu" | "Ketu">, Body> = {
  Sun: "Sun", Moon: "Moon", Mars: "Mars", Mercury: "Mercury", Jupiter: "Jupiter", Venus: "Venus", Saturn: "Saturn",
};

/** Computes a full sidereal (Lahiri) birth chart. */
export function computeChart(eph: Ephemeris, birth: BirthInput, opts: ChartOptions = {}): Chart {
  const jdTT = ttFromUT(birth.jdUT);
  const t = centuriesTT(jdTT);
  const f = frames(t);
  const ayan = lahiri(jdTT);
  // Sidereal = true-equinox longitude − nutation − mean ayanamsa (ayanamsa including nutation).
  const toSid = (tropical: number) => norm360(tropical - f.dpsi / DEG - ayan);

  const lagnaLon = toSid(tropicalAscendant(birth.jdUT, birth.latitude, birth.longitude, f, t));
  const lagnaSign = Math.floor(lagnaLon / 30);

  const raw: { graha: Graha; lon: number; lat: number; speed: number }[] = [];
  for (const g of GRAHAS) {
    if (g === "Rahu" || g === "Ketu") continue;
    const p = eph.position(BODY[g], jdTT, f);
    raw.push({ graha: g, lon: toSid(p.longitude), lat: p.latitude, speed: p.speed });
  }
  const nodeTrop = opts.node === "true" ? eph.trueNode(jdTT, f) : meanNode(jdTT, f.dpsi);
  const rahu = toSid(nodeTrop);
  raw.push({ graha: "Rahu", lon: rahu, lat: 0, speed: -0.053 });
  raw.push({ graha: "Ketu", lon: norm360(rahu + 180), lat: 0, speed: -0.053 });

  const sun = raw[0]!;
  const grahas: GrahaPosition[] = raw.map((r) => {
    const sign = Math.floor(r.lon / 30);
    const nk = nakshatraOf(r.lon);
    const retro = r.graha === "Rahu" || r.graha === "Ketu" ? true : r.speed < 0;
    const orb = COMBUST_ORB[r.graha];
    const combust = orb ? Math.abs(angleDiff(r.lon, sun.lon)) < (retro ? orb[1] : orb[0]) : false;
    return {
      graha: r.graha, longitude: r.lon, latitude: r.lat, speed: r.speed,
      sign, signName: SIGNS[sign]!, signLord: SIGN_LORDS[sign]!, degreeInSign: r.lon - sign * 30,
      nakshatra: nk.index + 1, nakshatraName: nk.name, nakshatraLord: nk.lord, pada: nk.pada,
      house: ((sign - lagnaSign + 12) % 12) + 1, retrograde: retro, combust,
    };
  });

  // Weekday runs sunrise to sunrise.
  const offsetDays = birth.utcOffsetMinutes / 1440;
  const localJd = birth.jdUT + offsetDays;
  const localMidnight = Math.floor(localJd - 0.5) + 0.5; // local civil midnight, as a "local" JD
  const rise = sunrise(eph, localMidnight - offsetDays, birth.latitude, birth.longitude);
  let weekday = (Math.floor(localMidnight + 1.5)) % 7; // 0 = Sunday
  if (rise !== null && birth.jdUT < rise) weekday = (weekday + 6) % 7;

  const moon = raw[1]!;
  const lagnaNk = nakshatraOf(lagnaLon);
  return {
    ayanamsa: ayan + f.dpsi / DEG,
    lagna: { longitude: lagnaLon, sign: lagnaSign, signName: SIGNS[lagnaSign]!, degreeInSign: lagnaLon - lagnaSign * 30, nakshatraName: lagnaNk.name, pada: lagnaNk.pada },
    grahas,
    panchang: panchang(sun.lon, moon.lon, weekday),
    sunriseJdUT: rise,
    dasha: vimshottari(moon.lon, birth.jdUT, opts.dasha),
  };
}

/** Sign of each graha and the lagna in a divisional chart. */
export function divisionalChart(chart: Chart, d: Varga): { lagna: number; grahas: Record<Graha, number> } {
  const grahas = {} as Record<Graha, number>;
  for (const g of chart.grahas) grahas[g.graha] = vargaSign(g.longitude, d);
  return { lagna: vargaSign(chart.lagna.longitude, d), grahas };
}
