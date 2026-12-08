import cityTimezones from "city-timezones";
import type { Place } from "@/lib/types";

interface CityRow {
  city: string; city_ascii: string; lat: number; lng: number; pop: number;
  country: string; iso2: string; province: string; timezone: string;
}

const rows = cityTimezones.cityMapping as CityRow[];

export function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") ?? "").trim().toLowerCase();
  if (q.length < 2) return Response.json({ places: [] });
  const matches = rows
    .filter((r) => r.city_ascii.toLowerCase().startsWith(q) || r.city.toLowerCase().startsWith(q))
    .sort((a, b) => (b.iso2 === "IN" ? 1 : 0) - (a.iso2 === "IN" ? 1 : 0) || b.pop - a.pop)
    .slice(0, 12);
  const places: Place[] = matches.map((r) => ({
    name: r.city, region: r.province, country: r.country,
    latitude: r.lat, longitude: r.lng, timeZone: r.timezone,
  }));
  return Response.json({ places });
}
