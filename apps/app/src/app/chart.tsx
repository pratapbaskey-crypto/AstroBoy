import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import { VARGA_NAMES, type Varga } from "@astroboy/engine";
import { Card, Heading, Muted, Segmented } from "@/components/ui";
import { NorthChart } from "@/components/NorthChart";
import { SouthChart } from "@/components/SouthChart";
import { PlanetTable } from "@/components/PlanetTable";
import { DashaView } from "@/components/DashaView";
import { PanchangView } from "@/components/PanchangView";
import { signContents } from "@/components/chart-labels";
import { colors, space } from "@/lib/theme";
import type { BirthDetails, ChartResponse } from "@/lib/types";

const TABS = ["Charts", "Planets", "Dasha", "Panchang"] as const;
const STYLES = ["North", "South"] as const;
const VARGA_OPTIONS = ["D1", "D2", "D3", "D4", "D7", "D9", "D10", "D12", "D16", "D20", "D24", "D27", "D30", "D40", "D45", "D60"] as const;

export default function ChartScreen() {
  const params = useLocalSearchParams<Record<keyof BirthDetails, string>>();
  const [data, setData] = useState<ChartResponse | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<(typeof TABS)[number]>("Charts");
  const [style, setStyle] = useState<(typeof STYLES)[number]>("North");
  const [varga, setVarga] = useState<(typeof VARGA_OPTIONS)[number]>("D9");
  const { width } = useWindowDimensions();
  const chartSize = Math.min(360, width - space(16));

  useEffect(() => {
    const body: BirthDetails = {
      name: params.name ?? "", date: params.date ?? "", time: params.time ?? "", place: params.place ?? "",
      latitude: Number(params.latitude), longitude: Number(params.longitude), timeZone: params.timeZone ?? "",
    };
    fetch("/api/chart", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Something went wrong.");
        setData(j);
      })
      .catch((e: Error) => setError(e.message));
  }, [params.name, params.date, params.time, params.place, params.latitude, params.longitude, params.timeZone]);

  if (error) return <View style={styles.center}><Text style={styles.error}>{error}</Text></View>;
  if (!data) return <View style={styles.center}><ActivityIndicator color={colors.accent} /></View>;

  const { chart, birth } = data;
  const Draw = style === "North" ? NorthChart : SouthChart;
  const offset = data.utcOffsetMinutes;
  const offsetText = `UTC${offset >= 0 ? "+" : "-"}${String(Math.floor(Math.abs(offset) / 60)).padStart(2, "0")}:${String(Math.abs(offset) % 60).padStart(2, "0")}`;
  const dNum = Number(varga.slice(1)) as Varga;

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Stack.Screen options={{ title: birth.name || "Kundli" }} />
      <Card>
        <Heading>{birth.name || "Birth chart"}</Heading>
        <Muted>{birth.date} {birth.time} ({offsetText}) · {birth.place}</Muted>
        <Muted>Lagna {chart.lagna.signName} · Moon {chart.grahas[1]!.signName}, {chart.grahas[1]!.nakshatraName} · {chart.panchang.tithi.paksha} {chart.panchang.tithi.name}</Muted>
      </Card>
      <Segmented options={TABS} value={tab} onChange={setTab} />

      {tab === "Charts" && (
        <>
          <Segmented options={STYLES} value={style} onChange={setStyle} />
          <View style={styles.charts}>
            <Card style={{ ...styles.chartCard, width: chartSize + space(8) + 2 }}>
              <Text style={styles.chartTitle}>Rasi (D1)</Text>
              <Draw data={signContents(chart, data.vargas.D1!, true)} size={chartSize} title="Rasi" />
            </Card>
            <Card style={{ ...styles.chartCard, width: chartSize + space(8) + 2 }}>
              <Text style={styles.chartTitle}>{VARGA_NAMES[dNum]} ({varga})</Text>
              <Draw data={signContents(chart, data.vargas[varga]!, false)} size={chartSize} title={varga} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ alignSelf: "stretch" }}>
                <Segmented options={VARGA_OPTIONS} value={varga} onChange={setVarga} />
              </ScrollView>
            </Card>
          </View>
        </>
      )}
      {tab === "Planets" && <Card><PlanetTable chart={chart} /></Card>}
      {tab === "Dasha" && <Card><Heading>Vimshottari dasha</Heading><DashaView periods={chart.dasha} timeZone={birth.timeZone} /></Card>}
      {tab === "Panchang" && <Card><Heading>Panchang at birth</Heading><PanchangView chart={chart} timeZone={birth.timeZone} /></Card>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: space(4), gap: space(4), maxWidth: 820, width: "100%", alignSelf: "center" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: space(6) },
  error: { color: "#B91C1C", fontSize: 15, textAlign: "center" },
  charts: { flexDirection: "row", flexWrap: "wrap", gap: space(4), justifyContent: "center" },
  chartCard: { alignItems: "center" },
  chartTitle: { fontSize: 15, fontWeight: "700", color: colors.text },
});
