import type { Chart } from "@astroboy/engine";
import { Row } from "./ui";
import { dms, formatJd } from "@/lib/format";

export function PanchangView({ chart, timeZone }: { chart: Chart; timeZone: string }) {
  const p = chart.panchang;
  return (
    <>
      <Row label="Tithi" value={`${p.tithi.paksha} ${p.tithi.name} (${p.tithi.number})`} />
      <Row label="Nakshatra" value={`${p.nakshatra.name}, pada ${p.nakshatra.pada}`} />
      <Row label="Yoga" value={p.yoga.name} />
      <Row label="Karana" value={p.karana.name} />
      <Row label="Vara" value={p.vara.name} />
      <Row label="Sunrise" value={chart.sunriseJdUT ? formatJd(chart.sunriseJdUT, timeZone, true) : "No sunrise that day"} />
      <Row label="Ayanamsa (Lahiri)" value={dms(chart.ayanamsa)} />
    </>
  );
}
