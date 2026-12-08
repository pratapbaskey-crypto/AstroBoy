/// <reference types="node" />
import { readFileSync, existsSync } from "node:fs";
import { Ephemeris } from "@astroboy/engine";

let cached: Ephemeris | null = null;

/**
 * Loads the JPL ephemeris once per server process. Set EPHEMERIS_PATH to a
 * DE440s (or DE440) .bsp file; scripts/fetch-ephemeris.sh downloads one.
 */
export function getEphemeris(): Ephemeris {
  if (cached) return cached;
  const path = process.env.EPHEMERIS_PATH;
  if (!path || !existsSync(path)) {
    throw new Error("Ephemeris file not found. Set EPHEMERIS_PATH to a JPL .bsp file (see scripts/fetch-ephemeris.sh).");
  }
  const buf = readFileSync(path);
  cached = Ephemeris.fromBuffer(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer);
  return cached;
}
