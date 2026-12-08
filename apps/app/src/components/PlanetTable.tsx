import { ScrollView, StyleSheet, Text, View } from "react-native";
import type { Chart } from "@astroboy/engine";
import { colors } from "@/lib/theme";
import { dms } from "@/lib/format";

const COLS = [
  { key: "Planet", w: 92 }, { key: "Sign", w: 96 }, { key: "Degree", w: 84 }, { key: "Nakshatra", w: 130 },
  { key: "Pada", w: 44 }, { key: "Lord", w: 72 }, { key: "House", w: 52 }, { key: "Status", w: 110 },
];

export function PlanetTable({ chart }: { chart: Chart }) {
  const rows = [
    { name: "Lagna", sign: chart.lagna.signName, deg: dms(chart.lagna.degreeInSign), nak: chart.lagna.nakshatraName, pada: String(chart.lagna.pada), lord: "", house: "1", status: "" },
    ...chart.grahas.map((g) => ({
      name: g.graha, sign: g.signName, deg: dms(g.degreeInSign), nak: g.nakshatraName, pada: String(g.pada),
      lord: g.nakshatraLord, house: String(g.house),
      status: [g.retrograde && g.graha !== "Rahu" && g.graha !== "Ketu" ? "Retrograde" : "", g.combust ? "Combust" : ""].filter(Boolean).join(", "),
    })),
  ];
  return (
    <ScrollView horizontal>
      <View>
        <View style={[styles.tr, styles.head]}>
          {COLS.map((c) => <Text key={c.key} style={[styles.th, { width: c.w }]}>{c.key}</Text>)}
        </View>
        {rows.map((r) => (
          <View key={r.name} style={styles.tr}>
            {[r.name, r.sign, r.deg, r.nak, r.pada, r.lord, r.house, r.status].map((v, i) => (
              <Text key={i} style={[styles.td, { width: COLS[i]!.w }, i === 0 && styles.first]}>{v}</Text>
            ))}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  tr: { flexDirection: "row", borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line, paddingVertical: 8 },
  head: { borderBottomWidth: 1, borderBottomColor: colors.text },
  th: { fontSize: 12, fontWeight: "700", color: colors.muted, paddingHorizontal: 4 },
  td: { fontSize: 14, color: colors.text, paddingHorizontal: 4, fontVariant: ["tabular-nums"] },
  first: { fontWeight: "700" },
});
