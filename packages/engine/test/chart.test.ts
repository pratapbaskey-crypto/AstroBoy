import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { Ephemeris } from "../src/ephemeris.js";
import { computeChart, divisionalChart } from "../src/chart.js";
import { angleDiff } from "../src/math.js";
import { julianDay } from "../src/time.js";
import se from "./fixtures/se-lahiri.json" with { type: "json" };

const DE_FILE = process.env.DE_FILE ?? "";
const haveFile = DE_FILE !== "" && existsSync(DE_FILE);
const arcsec = (a: number, b: number) => Math.abs(angleDiff(a, b)) * 3600;

describe.skipIf(!haveFile)("sidereal charts agree with an independent reference (Swiss Ephemeris, Lahiri)", () => {
  const eph = haveFile ? Ephemeris.fromBuffer(readFileSync(DE_FILE).buffer as ArrayBuffer) : null;
  for (const row of se) {
    it(`${row.place} ${row.local.join("-")}`, () => {
      const birth = { jdUT: row.jdUT, latitude: row.latitude, longitude: row.longitude, utcOffsetMinutes: row.utcOffsetMinutes };
      const mean = computeChart(eph!, birth);
      const tru = computeChart(eph!, birth, { node: "true" });
      for (const [g, ref] of Object.entries(row.grahas)) {
        const p = mean.grahas.find((x) => x.graha === g)!;
        // The reference here uses the Moshier theory (about 1" accuracy), so allow 3".
        expect(arcsec(p.longitude, ref.lon), `${g} longitude (arcsec)`).toBeLessThan(3);
        expect(Math.sign(p.speed), `${g} direction`).toBe(Math.sign(ref.speed));
      }
      expect(arcsec(mean.grahas.find((x) => x.graha === "Rahu")!.longitude, row.meanNode), "mean node").toBeLessThan(3);
      // Osculating-node definitions differ slightly between programs; 30" is far below any chart effect.
      expect(arcsec(tru.grahas.find((x) => x.graha === "Rahu")!.longitude, row.trueNode), "true node").toBeLessThan(30);
      expect(arcsec(mean.lagna.longitude, row.ascendant), "ascendant").toBeLessThan(10);
      expect(arcsec(mean.ayanamsa, row.ayanamsa), "ayanamsa").toBeLessThan(2);
    });
  }
});

describe.skipIf(!haveFile)("whole chart for a known birth", () => {
  const eph = haveFile ? Ephemeris.fromBuffer(readFileSync(DE_FILE).buffer as ArrayBuffer) : null;
  // 1947-08-15 00:00 IST, New Delhi.
  const chart = haveFile ? computeChart(eph!, { jdUT: julianDay(1947, 8, 14, 18.5), latitude: 28.6139, longitude: 77.209, utcOffsetMinutes: 330 }) : null;
  it("has a Taurus lagna and the Moon in Pushya", () => {
    expect(chart!.lagna.signName).toBe("Taurus");
    const moon = chart!.grahas.find((g) => g.graha === "Moon")!;
    expect(moon.signName).toBe("Cancer");
    expect(moon.nakshatraName).toBe("Pushya");
  });
  it("counts the weekday from sunrise: midnight after Thursday is still Thursday", () => {
    expect(chart!.panchang.vara.name).toBe("Guruvara");
  });
  it("starts with a Saturn mahadasha (Pushya is ruled by Saturn) that spans 19 years", () => {
    const first = chart!.dasha[0]!;
    expect(first.lord).toBe("Saturn");
    expect((first.endJd - first.startJd) / 365.25).toBeCloseTo(19, 6);
    expect(first.startJd).toBeLessThanOrEqual(julianDay(1947, 8, 14, 18.5));
    expect(first.sub![0]!.lord).toBe("Saturn");
    expect(first.sub![1]!.lord).toBe("Mercury");
  });
  it("produces a navamsa chart", () => {
    const d9 = divisionalChart(chart!, 9);
    expect(d9.lagna).toBeGreaterThanOrEqual(0);
    expect(Object.keys(d9.grahas)).toHaveLength(9);
  });
});
