import type { Chart, Graha } from "@astroboy/engine";

export interface BirthDetails {
  name: string;
  /** YYYY-MM-DD, local civil date at the birth place. */
  date: string;
  /** HH:MM or HH:MM:SS, 24-hour local time. */
  time: string;
  place: string;
  latitude: number;
  longitude: number;
  /** IANA time zone, e.g. Asia/Kolkata. */
  timeZone: string;
}

export interface VargaPlacement {
  lagna: number;
  grahas: Record<Graha, number>;
}

export interface ChartResponse {
  birth: BirthDetails;
  jdUT: number;
  utcOffsetMinutes: number;
  chart: Chart;
  vargas: Record<string, VargaPlacement>;
}

export interface Place {
  name: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
  timeZone: string;
}
