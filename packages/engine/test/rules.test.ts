import { describe, it, expect } from "vitest";
import { vargaSign } from "../src/vargas.js";
import { vimshottari, runningDasha } from "../src/dasha.js";
import { panchang, karanaName } from "../src/panchang.js";
import { localToJulianDayUT, utcOffsetMinutes } from "../src/zone.js";
import { julianDay } from "../src/time.js";

describe("divisional charts", () => {
  it("navamsa starts from Aries, Capricorn, Libra, Cancer by element", () => {
    expect(vargaSign(0.5, 9)).toBe(0);         // Aries 0°30' → Aries
    expect(vargaSign(30.5, 9)).toBe(9);        // Taurus → Capricorn
    expect(vargaSign(60.5, 9)).toBe(6);        // Gemini → Libra
    expect(vargaSign(90.5, 9)).toBe(3);        // Cancer → Cancer
    expect(vargaSign(29.9, 9)).toBe(8);        // last navamsa of Aries → Sagittarius
  });
  it("hora gives Leo or Cancer only", () => {
    expect(vargaSign(10, 2)).toBe(4);   // odd sign, first half → Leo
    expect(vargaSign(20, 2)).toBe(3);
    expect(vargaSign(40, 2)).toBe(3);   // even sign, first half → Cancer
    expect(vargaSign(50, 2)).toBe(4);
  });
  it("drekkana uses the 1st, 5th and 9th signs", () => {
    expect(vargaSign(5, 3)).toBe(0);
    expect(vargaSign(15, 3)).toBe(4);
    expect(vargaSign(25, 3)).toBe(8);
  });
  it("dasamsa of an even sign starts from the 9th", () => {
    expect(vargaSign(30.1, 10)).toBe(9);
  });
  it("trimsamsa of an odd sign follows Mars, Saturn, Jupiter, Mercury, Venus", () => {
    expect([2, 7, 15, 20, 28].map((d) => vargaSign(d, 30))).toEqual([0, 10, 8, 2, 6]);
  });
  it("shashtiamsa counts half degrees from the sign itself", () => {
    expect(vargaSign(30 + 0.6, 60)).toBe(2);
  });
});

describe("Vimshottari", () => {
  it("Moon at 0° Ashwini starts a full Ketu dasha at birth", () => {
    const d = vimshottari(0, 2451545, { levels: 1 });
    expect(d[0]!.lord).toBe("Ketu");
    expect(d[0]!.startJd).toBe(2451545);
    expect(d.map((p) => p.lord)).toEqual(["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"]);
    expect((d[8]!.endJd - d[0]!.startJd) / 365.25).toBeCloseTo(120, 9);
  });
  it("Moon halfway through Bharani leaves 10 years of Venus", () => {
    const span = 360 / 27;
    const d = vimshottari(span * 1.5, 2451545, { levels: 2 });
    expect(d[0]!.lord).toBe("Venus");
    expect((d[0]!.endJd - 2451545) / 365.25).toBeCloseTo(10, 9);
    const now = runningDasha(d, 2451545);
    expect(now.map((p) => p.lord)[0]).toBe("Venus");
    expect(now).toHaveLength(2);
  });
});

describe("panchang", () => {
  it("new moon is Amavasya ending, then Shukla Pratipada with Kimstughna karana", () => {
    const p = panchang(100, 100.1, 0);
    expect(p.tithi.name).toBe("Pratipada");
    expect(p.tithi.paksha).toBe("Shukla");
    expect(p.karana.name).toBe("Kimstughna");
    expect(panchang(100, 99.9, 0).tithi.name).toBe("Amavasya");
  });
  it("full moon tithi is Purnima", () => {
    expect(panchang(0, 179, 3).tithi.name).toBe("Purnima");
  });
  it("karanas cycle through the seven movable ones", () => {
    expect([1, 2, 7, 8, 56].map(karanaName)).toEqual(["Bava", "Balava", "Vishti", "Bava", "Vishti"]);
  });
});

describe("time zones", () => {
  it("knows India's war time and IST", () => {
    expect(utcOffsetMinutes("Asia/Kolkata", Date.UTC(1943, 2, 10))).toBe(390);
    expect(utcOffsetMinutes("Asia/Kolkata", Date.UTC(1990, 0, 1))).toBe(330);
  });
  it("converts local birth time to UT", () => {
    const r = localToJulianDayUT({ year: 1947, month: 8, day: 15, hour: 0, minute: 0 }, "Asia/Kolkata");
    expect(r.utcOffsetMinutes).toBe(330);
    expect(r.jdUT).toBeCloseTo(julianDay(1947, 8, 14, 18.5), 9);
  });
  it("handles daylight saving", () => {
    expect(localToJulianDayUT({ year: 2020, month: 7, day: 1, hour: 12, minute: 0 }, "Europe/London").utcOffsetMinutes).toBe(60);
  });
});
