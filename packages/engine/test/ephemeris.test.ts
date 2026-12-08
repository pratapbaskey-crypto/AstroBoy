import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { Ephemeris, meanNode, type Body } from "../src/ephemeris.js";
import { frames, greenwichApparentSiderealTime } from "../src/frames.js";
import { centuriesTT, julianDay, deltaT } from "../src/time.js";
import { angleDiff } from "../src/math.js";
import fixtures from "./fixtures/skyfield-de421.json" with { type: "json" };

const DE_FILE = process.env.DE_FILE ?? "";
const haveFile = DE_FILE !== "" && existsSync(DE_FILE);
if (!haveFile) console.warn("DE_FILE not set: skipping ephemeris comparison tests");

describe.skipIf(!haveFile)("positions match Skyfield on DE421 to under 1 arcsecond", () => {
  const eph = haveFile ? Ephemeris.fromBuffer(readFileSync(DE_FILE).buffer as ArrayBuffer) : null;
  for (const row of fixtures) {
    it(`JD ${row.jdTT}`, () => {
      const f = frames(centuriesTT(row.jdTT));
      for (const [body, ref] of Object.entries(row.bodies)) {
        const p = eph!.position(body as Body, row.jdTT, f);
        expect(Math.abs(angleDiff(p.longitude, ref.lon)) * 3600, `${body} longitude (arcsec)`).toBeLessThan(1);
        expect(Math.abs(p.latitude - ref.lat) * 3600, `${body} latitude (arcsec)`).toBeLessThan(1);
      }
    });
  }
  it("true node stays within 2° of the mean node", () => {
    for (const row of fixtures) {
      const f = frames(centuriesTT(row.jdTT));
      expect(Math.abs(angleDiff(eph!.trueNode(row.jdTT, f), meanNode(row.jdTT, f.dpsi)))).toBeLessThan(2);
    }
  });
});

describe("sidereal time", () => {
  it("matches Skyfield GAST to under 0.01 s", () => {
    for (const row of fixtures) {
      const t = centuriesTT(row.ut1.jdUT1); // TT ≈ UT1 here only changes GAST by microseconds
      const f = frames(t);
      const gast = greenwichApparentSiderealTime(row.ut1.jdUT1, t, f.dpsi, f.meanObliquity) * 12 / Math.PI;
      let d = Math.abs(gast - row.ut1.gastHours) * 3600;
      if (d > 43200) d = 86400 - d;
      expect(d).toBeLessThan(0.01);
    }
  });
});

describe("time", () => {
  it("Julian Day of known dates", () => {
    expect(julianDay(2000, 1, 1, 12)).toBe(2451545.0);
    expect(julianDay(1957, 10, 4.81)).toBeCloseTo(2436116.31, 6); // Meeus example 7.a
    expect(julianDay(1600, 1, 1)).toBe(2305447.5);
  });
  it("ΔT is close to published values", () => {
    expect(deltaT(julianDay(1900, 1, 1))).toBeCloseTo(-2.7, 0);
    expect(deltaT(julianDay(1950, 1, 1))).toBeCloseTo(29.1, 0);
    expect(deltaT(julianDay(2000, 1, 1))).toBeCloseTo(63.8, 0);
    expect(deltaT(julianDay(2020, 1, 1))).toBeCloseTo(69.4, 0);
  });
});
