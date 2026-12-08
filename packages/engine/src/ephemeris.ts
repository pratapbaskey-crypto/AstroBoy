import { type Vec3, add, sub, scale, norm, dot, apply, norm360 } from "./math.js";
import { SpkFile, NAIF } from "./spk.js";
import { frames, type FrameSet } from "./frames.js";
import { centuriesTT, tdbMinusTT, SECONDS_PER_DAY } from "./time.js";

export type Body = "Sun" | "Moon" | "Mercury" | "Venus" | "Mars" | "Jupiter" | "Saturn" | "Uranus" | "Neptune" | "Pluto";

const C_KM_PER_DAY = 299792.458 * SECONDS_PER_DAY;

const BODY_ID: Record<Exclude<Body, "Moon">, number> = {
  Sun: NAIF.SUN, Mercury: NAIF.MERCURY_BARY, Venus: NAIF.VENUS_BARY, Mars: NAIF.MARS_BARY,
  Jupiter: NAIF.JUPITER_BARY, Saturn: NAIF.SATURN_BARY, Uranus: NAIF.URANUS_BARY,
  Neptune: NAIF.NEPTUNE_BARY, Pluto: NAIF.PLUTO_BARY,
};

export interface EclipticPosition {
  /** Apparent geocentric ecliptic longitude, true equinox of date (degrees). */
  longitude: number;
  /** Ecliptic latitude (degrees). */
  latitude: number;
  /** Distance (AU). */
  distanceAu: number;
  /** Rate of change of longitude (degrees per day). Negative means retrograde. */
  speed: number;
}

const AU_KM = 149597870.7;

/** Computes apparent planetary positions from a JPL DE ephemeris file. */
export class Ephemeris {
  constructor(readonly spk: SpkFile) {}

  static fromBuffer(buffer: ArrayBuffer): Ephemeris {
    return new Ephemeris(new SpkFile(buffer));
  }

  private ssb(id: number, jdTDB: number): { pos: Vec3; vel: Vec3 } {
    if (id === NAIF.EARTH || id === NAIF.MOON) {
      const emb = this.spk.stateOf(NAIF.EMB, NAIF.SSB, jdTDB);
      const rel = this.spk.stateOf(id, NAIF.EMB, jdTDB);
      return { pos: add(emb.pos, rel.pos), vel: add(emb.vel, rel.vel) };
    }
    return this.spk.stateOf(id, NAIF.SSB, jdTDB);
  }

  /** Astrometric-then-apparent geocentric vector in ICRF axes (km). */
  private apparentVector(body: Body, jdTDB: number): Vec3 {
    const id = body === "Moon" ? NAIF.MOON : BODY_ID[body];
    const earth = this.ssb(NAIF.EARTH, jdTDB);
    // Light-time iteration.
    let lt = 0;
    let p: Vec3 = [0, 0, 0];
    for (let i = 0; i < 4; i++) {
      p = sub(this.ssb(id, jdTDB - lt).pos, earth.pos);
      lt = norm(p) / C_KM_PER_DAY;
    }
    // Annual aberration (relativistic form, SOFA iauAb without the gravitational term).
    const dist = norm(p);
    const u = scale(p, 1 / dist);
    const v = scale(earth.vel, 1 / C_KM_PER_DAY);
    const bm1 = Math.sqrt(1 - dot(v, v));
    const pdv = dot(u, v);
    const w1 = 1 + pdv / (1 + bm1);
    const w2 = 1 + pdv;
    let q: Vec3 = [(bm1 * u[0] + w1 * v[0]) / w2, (bm1 * u[1] + w1 * v[1]) / w2, (bm1 * u[2] + w1 * v[2]) / w2];
    q = scale(q, dist / norm(q));
    return q;
  }

  /** Geometric geocentric Moon state (km, km/day), ICRF axes. */
  moonGeocentricState(jdTDB: number): { pos: Vec3; vel: Vec3 } {
    const m = this.spk.stateOf(NAIF.MOON, NAIF.EMB, jdTDB);
    const e = this.spk.stateOf(NAIF.EARTH, NAIF.EMB, jdTDB);
    return { pos: sub(m.pos, e.pos), vel: sub(m.vel, e.vel) };
  }

  private eclipticAt(body: Body, jdTT: number, f: FrameSet): { lon: number; lat: number; dist: number } {
    const jdTDB = jdTT + tdbMinusTT(jdTT) / SECONDS_PER_DAY;
    const v = apply(f.toEclipticOfDate, this.apparentVector(body, jdTDB));
    const dist = norm(v);
    return {
      lon: norm360(Math.atan2(v[1], v[0]) * 180 / Math.PI),
      lat: Math.asin(v[2] / dist) * 180 / Math.PI,
      dist,
    };
  }

  /** Apparent geocentric position on the ecliptic of date for a TT Julian Day. */
  position(body: Body, jdTT: number, frameSet?: FrameSet): EclipticPosition {
    const f = frameSet ?? frames(centuriesTT(jdTT));
    const now = this.eclipticAt(body, jdTT, f);
    // Speed by central difference over ±0.01 day (frames change negligibly in that span).
    const h = 0.01;
    const a = this.eclipticAt(body, jdTT - h, f).lon;
    const b = this.eclipticAt(body, jdTT + h, f).lon;
    let d = b - a;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    return { longitude: now.lon, latitude: now.lat, distanceAu: now.dist / AU_KM, speed: d / (2 * h) };
  }

  /**
   * True (osculating) lunar node, tropical longitude of date (degrees),
   * from the geocentric Moon's orbital angular momentum.
   */
  trueNode(jdTT: number, frameSet?: FrameSet): number {
    const f = frameSet ?? frames(centuriesTT(jdTT));
    const jdTDB = jdTT + tdbMinusTT(jdTT) / SECONDS_PER_DAY;
    const s = this.moonGeocentricState(jdTDB);
    const r = apply(f.toEclipticOfDate, s.pos);
    const v = apply(f.toEclipticOfDate, s.vel);
    const hx = r[1] * v[2] - r[2] * v[1];
    const hy = r[2] * v[0] - r[0] * v[2];
    return norm360(Math.atan2(hx, -hy) * 180 / Math.PI);
  }
}

/** Mean lunar node, tropical longitude on the true equinox of date (degrees). Meeus ch. 47. */
export function meanNode(jdTT: number, dpsiRad = 0): number {
  const t = centuriesTT(jdTT);
  const omega = 125.0445479 - 1934.1362891 * t + 0.0020754 * t * t + t ** 3 / 467441 - t ** 4 / 60616000;
  return norm360(omega + dpsiRad * 180 / Math.PI);
}
