import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { runningDasha, type DashaPeriod, julianDayFromDate } from "@astroboy/engine";
import { colors, space } from "@/lib/theme";
import { formatJd } from "@/lib/format";

function PeriodRow({ p, depth, tz, running, path }: { p: DashaPeriod; depth: number; tz: string; running: DashaPeriod[]; path: string }) {
  const isRunning = running[depth] === p || (running[depth]?.startJd === p.startJd && running[depth]?.lord === p.lord);
  const [open, setOpen] = useState(isRunning && depth < 1);
  const years = (p.endJd - p.startJd) / 365.25;
  return (
    <View>
      <Pressable onPress={() => p.sub && setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }}
        style={[styles.row, { paddingLeft: space(2) + depth * space(5) }, isRunning && styles.running]}>
        <Text style={[styles.lord, depth > 0 && styles.subLord]}>{p.sub ? (open ? "▾ " : "▸ ") : "   "}{path}{p.lord}</Text>
        <Text style={styles.dates}>{formatJd(p.startJd, tz)} – {formatJd(p.endJd, tz)}</Text>
        {depth === 0 && <Text style={styles.years}>{years.toFixed(1)} y</Text>}
      </Pressable>
      {open && p.sub?.map((s) => <PeriodRow key={s.startJd} p={s} depth={depth + 1} tz={tz} running={running} path={`${path}${p.lord.slice(0, 2)} / `} />)}
    </View>
  );
}

export function DashaView({ periods, timeZone }: { periods: DashaPeriod[]; timeZone: string }) {
  const running = runningDasha(periods, julianDayFromDate(new Date()));
  return (
    <View>
      {running.length > 0 && (
        <Text style={styles.now}>Running now: {running.map((r) => r.lord).join(" / ")}</Text>
      )}
      {periods.map((p) => <PeriodRow key={p.startJd} p={p} depth={0} tz={timeZone} running={running} path="" />)}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 9, paddingRight: space(2), borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line, gap: space(2) },
  running: { backgroundColor: colors.accentSoft },
  lord: { fontSize: 15, fontWeight: "700", color: colors.text, flex: 1 },
  subLord: { fontWeight: "500", fontSize: 14 },
  dates: { fontSize: 13, color: colors.muted, fontVariant: ["tabular-nums"] },
  years: { fontSize: 13, color: colors.muted, width: 48, textAlign: "right" },
  now: { fontSize: 14, color: colors.accent, fontWeight: "700", marginBottom: space(2) },
});
