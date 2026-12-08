import Svg, { Line, Rect, Text as SvgText, G } from "react-native-svg";
import { colors } from "@/lib/theme";
import type { SignContents } from "./chart-labels";

const S = 300;
// Centre of each house's area (house 1 at the top diamond, counter-clockwise).
const HOUSE_CENTRE: [number, number][] = [
  [150, 80], [75, 35], [35, 75], [80, 150], [35, 225], [75, 265],
  [150, 220], [225, 265], [265, 225], [220, 150], [265, 75], [225, 35],
];
// Where the sign number sits: near the centre of the chart, inside each house.
const SIGN_NO: [number, number][] = [
  [150, 132], [75, 64], [64, 75], [132, 150], [64, 225], [75, 236],
  [150, 168], [225, 236], [236, 225], [168, 150], [236, 75], [225, 64],
];

/** North Indian (diamond) chart: houses are fixed, signs move with the lagna. */
export function NorthChart({ data, size = 320, title }: { data: SignContents; size?: number; title?: string }) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${S} ${S}`} accessibilityLabel={title ?? "North Indian chart"}>
      <Rect x={1} y={1} width={S - 2} height={S - 2} fill={colors.card} stroke={colors.chartLine} strokeWidth={2} />
      <Line x1={0} y1={0} x2={S} y2={S} stroke={colors.chartLine} strokeWidth={1.5} />
      <Line x1={S} y1={0} x2={0} y2={S} stroke={colors.chartLine} strokeWidth={1.5} />
      <Line x1={S / 2} y1={0} x2={S} y2={S / 2} stroke={colors.chartLine} strokeWidth={1.5} />
      <Line x1={S} y1={S / 2} x2={S / 2} y2={S} stroke={colors.chartLine} strokeWidth={1.5} />
      <Line x1={S / 2} y1={S} x2={0} y2={S / 2} stroke={colors.chartLine} strokeWidth={1.5} />
      <Line x1={0} y1={S / 2} x2={S / 2} y2={0} stroke={colors.chartLine} strokeWidth={1.5} />
      {HOUSE_CENTRE.map(([cx, cy], h) => {
        const sign = (data.lagnaSign + h) % 12;
        const items = data.bySign[sign]!;
        const lines = h === 0 ? ["Asc", ...items] : items;
        const lineH = 12;
        const top = cy - ((lines.length - 1) * lineH) / 2;
        const [nx, ny] = SIGN_NO[h]!;
        return (
          <G key={h}>
            <SvgText x={nx} y={ny + 4} fontSize={10} fill={colors.muted} textAnchor="middle">{sign + 1}</SvgText>
            {lines.map((t, i) => (
              <SvgText key={i} x={cx} y={top + i * lineH + 4} fontSize={10.5} fontWeight={t === "Asc" ? "700" : "500"}
                fill={t === "Asc" ? colors.accent : colors.text} textAnchor="middle">{t}</SvgText>
            ))}
          </G>
        );
      })}
    </Svg>
  );
}
