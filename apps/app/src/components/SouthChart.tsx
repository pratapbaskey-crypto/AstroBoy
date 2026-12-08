import Svg, { Line, Rect, Text as SvgText, G } from "react-native-svg";
import { SIGNS } from "@astroboy/engine";
import { colors } from "@/lib/theme";
import type { SignContents } from "./chart-labels";

const S = 300;
const C = S / 4;
// Grid cell (column, row) of each sign, Aries first. Signs are fixed; Pisces is top-left.
const CELL: [number, number][] = [
  [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0],
];

/** South Indian chart: signs are fixed, the lagna is marked with a diagonal. */
export function SouthChart({ data, size = 320, title }: { data: SignContents; size?: number; title?: string }) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${S} ${S}`} accessibilityLabel={title ?? "South Indian chart"}>
      <Rect x={1} y={1} width={S - 2} height={S - 2} fill={colors.card} stroke={colors.chartLine} strokeWidth={2} />
      {CELL.map(([col, row], sign) => {
        const x = col * C, y = row * C;
        const items = data.bySign[sign]!;
        const isLagna = sign === data.lagnaSign;
        return (
          <G key={sign}>
            <Rect x={x} y={y} width={C} height={C} fill="none" stroke={colors.chartLine} strokeWidth={1.5} />
            {isLagna && <Line x1={x} y1={y + 18} x2={x + 18} y2={y} stroke={colors.accent} strokeWidth={2} />}
            <SvgText x={x + C - 4} y={y + 11} fontSize={8.5} fill={colors.muted} textAnchor="end">{SIGNS[sign]!.slice(0, 3)}</SvgText>
            {(isLagna ? ["Asc", ...items] : items).map((t, i) => (
              <SvgText key={i} x={x + C / 2} y={y + 26 + i * 11.5} fontSize={10} fontWeight={t === "Asc" ? "700" : "500"}
                fill={t === "Asc" ? colors.accent : colors.text} textAnchor="middle">{t}</SvgText>
            ))}
          </G>
        );
      })}
      {title ? <SvgText x={S / 2} y={S / 2 + 4} fontSize={13} fontWeight="600" fill={colors.muted} textAnchor="middle">{title}</SvgText> : null}
    </Svg>
  );
}
