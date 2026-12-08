import type { Vec3 } from "./math.js";
import { J2000, SECONDS_PER_DAY } from "./time.js";

/** NAIF ids used in the JPL planetary ephemerides (DE4xx). */
export const NAIF = {
  SSB: 0, MERCURY_BARY: 1, VENUS_BARY: 2, EMB: 3, MARS_BARY: 4,
  JUPITER_BARY: 5, SATURN_BARY: 6, URANUS_BARY: 7, NEPTUNE_BARY: 8, PLUTO_BARY: 9,
  SUN: 10, MOON: 301, EARTH: 399,
} as const;

interface Segment {
  target: number;
  center: number;
  startEt: number;
  endEt: number;
  init: number;      // ET seconds of the first record start
  intlen: number;    // seconds covered by each record
  rsize: number;     // doubles per record
  n: number;         // number of records
  ncoef: number;     // Chebyshev coefficients per component
  dataStart: number; // index (in doubles, 0-based) of the first record
}

/**
 * Reader for binary SPK files (DAF format) holding type 2 segments, the
 * layout NASA JPL uses for its DE planetary ephemerides. Little-endian only.
 * Positions are in km, ICRF axes, time argument in TDB seconds past J2000.
 */
export class SpkFile {
  private readonly view: DataView;
  private readonly segments: Segment[] = [];

  constructor(buffer: ArrayBuffer) {
    this.view = new DataView(buffer);
    const idword = this.text(0, 8);
    if (!idword.startsWith("DAF/SPK")) throw new Error(`Not an SPK file: "${idword}"`);
    const fmt = this.text(88, 8);
    if (fmt !== "LTL-IEEE") throw new Error(`Unsupported byte order "${fmt}"`);
    const nd = this.view.getInt32(8, true);
    const ni = this.view.getInt32(12, true);
    if (nd !== 2 || ni !== 6) throw new Error("Unexpected SPK summary format");
    let record = this.view.getInt32(76, true); // FWARD
    const summaryDoubles = nd + Math.ceil(ni / 2); // 5
    while (record > 0) {
      const base = (record - 1) * 1024;
      const next = this.view.getFloat64(base, true);
      const count = this.view.getFloat64(base + 16, true);
      for (let i = 0; i < count; i++) {
        const s = base + 24 + i * summaryDoubles * 8;
        const startEt = this.view.getFloat64(s, true);
        const endEt = this.view.getFloat64(s + 8, true);
        const ints = s + 16;
        const target = this.view.getInt32(ints, true);
        const center = this.view.getInt32(ints + 4, true);
        const type = this.view.getInt32(ints + 12, true);
        const startAddr = this.view.getInt32(ints + 16, true);
        const endAddr = this.view.getInt32(ints + 20, true);
        if (type !== 2) continue;
        const trailer = (endAddr - 4) * 8; // last 4 doubles, addresses are 1-based
        const init = this.view.getFloat64(trailer, true);
        const intlen = this.view.getFloat64(trailer + 8, true);
        const rsize = this.view.getFloat64(trailer + 16, true);
        const n = this.view.getFloat64(trailer + 24, true);
        this.segments.push({
          target, center, startEt, endEt, init, intlen, rsize, n,
          ncoef: (rsize - 2) / 3, dataStart: startAddr - 1,
        });
      }
      record = next;
    }
    if (this.segments.length === 0) throw new Error("SPK file has no type 2 segments");
  }

  private text(offset: number, length: number): string {
    let s = "";
    for (let i = 0; i < length; i++) s += String.fromCharCode(this.view.getUint8(offset + i));
    return s.trim();
  }

  /** Time span covered, as TDB Julian Days. */
  get coverage(): { startJd: number; endJd: number } {
    const start = Math.max(...this.segments.map((s) => s.startEt));
    const end = Math.min(...this.segments.map((s) => s.endEt));
    return { startJd: J2000 + start / SECONDS_PER_DAY, endJd: J2000 + end / SECONDS_PER_DAY };
  }

  private segment(target: number, center: number, et: number): Segment {
    for (const s of this.segments)
      if (s.target === target && s.center === center && et >= s.startEt && et <= s.endEt) return s;
    throw new Error(`No ephemeris data for body ${target} relative to ${center} at this date`);
  }

  /** Position (km) and velocity (km/day) of target relative to center. */
  stateOf(target: number, center: number, jdTDB: number): { pos: Vec3; vel: Vec3 } {
    const et = (jdTDB - J2000) * SECONDS_PER_DAY;
    const s = this.segment(target, center, et);
    let idx = Math.floor((et - s.init) / s.intlen);
    if (idx >= s.n) idx = s.n - 1;
    if (idx < 0) idx = 0;
    const rec = (s.dataStart + idx * s.rsize) * 8;
    const mid = this.view.getFloat64(rec, true);
    const radius = this.view.getFloat64(rec + 8, true);
    const tau = (et - mid) / radius;
    const nc = s.ncoef;
    // Chebyshev polynomials T_k(tau) and their derivatives.
    const T = new Float64Array(nc);
    const dT = new Float64Array(nc);
    T[0] = 1; dT[0] = 0;
    if (nc > 1) { T[1] = tau; dT[1] = 1; }
    for (let k = 2; k < nc; k++) {
      T[k] = 2 * tau * T[k - 1]! - T[k - 2]!;
      dT[k] = 2 * T[k - 1]! + 2 * tau * dT[k - 1]! - dT[k - 2]!;
    }
    const pos: Vec3 = [0, 0, 0];
    const vel: Vec3 = [0, 0, 0];
    for (let c = 0; c < 3; c++) {
      const base = rec + 16 + c * nc * 8;
      let p = 0, v = 0;
      for (let k = 0; k < nc; k++) {
        const coef = this.view.getFloat64(base + k * 8, true);
        p += coef * T[k]!;
        v += coef * dT[k]!;
      }
      pos[c] = p;
      vel[c] = (v / radius) * SECONDS_PER_DAY;
    }
    return { pos, vel };
  }

  /** Does the file contain a segment for this pair? */
  has(target: number, center: number): boolean {
    return this.segments.some((s) => s.target === target && s.center === center);
  }
}
