import type { Chart, Graha } from "@astroboy/engine";
import type { VargaPlacement } from "@/lib/types";
import { GRAHA_SHORT } from "@/lib/format";

export interface SignContents {
  /** Planet labels per sign (0 = Aries), e.g. "Ma 12°" or "Sa(R)". */
  bySign: string[][];
  lagnaSign: number;
}

/** Groups planets by sign for a divisional chart, with degrees shown in D1 only. */
export function signContents(chart: Chart, varga: VargaPlacement, showDegrees: boolean): SignContents {
  const bySign: string[][] = Array.from({ length: 12 }, () => []);
  for (const g of chart.grahas) {
    const sign = varga.grahas[g.graha as Graha];
    const retro = g.retrograde && g.graha !== "Rahu" && g.graha !== "Ketu" ? "(R)" : "";
    const deg = showDegrees ? ` ${Math.floor(g.degreeInSign)}°` : "";
    bySign[sign]!.push(`${GRAHA_SHORT[g.graha]}${retro}${deg}`);
  }
  return { bySign, lagnaSign: varga.lagna };
}
