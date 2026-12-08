import { ASEC, type Mat3, mul, rotX, rotZ, normTau, TAU } from "./math.js";
import { NUT_ARGS, NUT_LON, NUT_OBL } from "./data/nutation2000b.js";
import { J2000 } from "./time.js";

/** Nutation in longitude and obliquity (radians), IAU 2000B model. t = TT centuries. */
export function nutation(t: number): { dpsi: number; deps: number } {
  // Fundamental arguments (Simon et al. 1994), linear terms only as 2000B specifies.
  const fa = [
    (485868.249036 + 1717915923.2178 * t) % 1296000,
    (1287104.79305 + 129596581.0481 * t) % 1296000,
    (335779.526232 + 1739527262.8478 * t) % 1296000,
    (1072260.70369 + 1602961601.2090 * t) % 1296000,
    (450160.398036 - 6962890.5431 * t) % 1296000,
  ].map((a) => a * ASEC);
  let dpsi = 0, deps = 0;
  for (let i = 0; i < NUT_ARGS.length; i++) {
    const n = NUT_ARGS[i]!;
    const arg = n[0]! * fa[0]! + n[1]! * fa[1]! + n[2]! * fa[2]! + n[3]! * fa[3]! + n[4]! * fa[4]!;
    const s = Math.sin(arg), c = Math.cos(arg);
    const L = NUT_LON[i]!, O = NUT_OBL[i]!;
    dpsi += (L[0]! + L[1]! * t) * s + L[2]! * c;
    deps += (O[0]! + O[1]! * t) * c + O[2]! * s;
  }
  // Units 0.1 µas, plus the fixed offsets that stand in for planetary nutation.
  dpsi = (dpsi - 1350) * 1e-7 * ASEC;
  deps = (deps + 3880) * 1e-7 * ASEC;
  return { dpsi, deps };
}

/** Mean obliquity of the ecliptic, IAU 2006 (radians). */
export function meanObliquity(t: number): number {
  return (84381.406 + t * (-46.836769 + t * (-0.0001831 + t * (0.00200340 + t * (-0.000000576 - 0.0000000434 * t))))) * ASEC;
}

/** Fukushima–Williams precession angles, IAU 2006 (radians). */
export function fwAngles(t: number): { gamb: number; phib: number; psib: number } {
  const gamb = (-0.052928 + t * (10.556378 + t * (0.4932044 + t * (-0.00031238 + t * (-0.000002788 + 0.0000000260 * t))))) * ASEC;
  const phib = (84381.412819 + t * (-46.811016 + t * (0.0511268 + t * (0.00053289 + t * (-0.000000440 - 0.0000000176 * t))))) * ASEC;
  const psib = (-0.041775 + t * (5038.481484 + t * (1.5584175 + t * (-0.00018522 + t * (-0.000026452 - 0.0000000148 * t))))) * ASEC;
  return { gamb, phib, psib };
}

export interface FrameSet {
  /** GCRS/ICRF → ecliptic of date, true equinox (frame bias, precession, nutation in longitude). */
  toEclipticOfDate: Mat3;
  dpsi: number;
  deps: number;
  meanObliquity: number;
  trueObliquity: number;
}

export function frames(t: number): FrameSet {
  const { gamb, phib, psib } = fwAngles(t);
  const { dpsi, deps } = nutation(t);
  const eps = meanObliquity(t);
  const toEclipticOfDate = mul(rotZ(-(psib + dpsi)), mul(rotX(phib), rotZ(gamb)));
  return { toEclipticOfDate, dpsi, deps, meanObliquity: eps, trueObliquity: eps + deps };
}

/** Earth rotation angle (radians) for a UT1 Julian Day. */
export function earthRotationAngle(jdUT1: number): number {
  const d = jdUT1 - J2000;
  const f = jdUT1 % 1; // fraction of the Julian Day (J2000 is a whole number), keeps precision
  return normTau(TAU * (f + 0.7790572732640 + 0.00273781191135448 * d));
}

/** Greenwich apparent sidereal time (radians), IAU 2006 with the 2000B equation of the equinoxes. */
export function greenwichApparentSiderealTime(jdUT1: number, t: number, dpsi: number, epsMean: number): number {
  const gmst = earthRotationAngle(jdUT1) +
    (0.014506 + t * (4612.156534 + t * (1.3915817 + t * (-0.00000044 + t * (-0.000029956 - 0.0000000368 * t))))) * ASEC;
  return normTau(gmst + dpsi * Math.cos(epsMean));
}
