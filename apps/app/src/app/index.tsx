import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { Button, Card, Heading, Muted } from "@/components/ui";
import { colors, space } from "@/lib/theme";
import type { Place } from "@/lib/types";

function Field({ label, ...props }: { label: string } & React.ComponentProps<typeof TextInput>) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput placeholderTextColor={colors.muted} style={styles.input} {...props} />
    </View>
  );
}

export default function BirthForm() {
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Place[]>([]);
  const [place, setPlace] = useState<Place | null>(null);
  const [manual, setManual] = useState(false);
  const [lat, setLat] = useState("");
  const [lon, setLon] = useState("");
  const [tz, setTz] = useState("Asia/Kolkata");
  const [error, setError] = useState("");

  useEffect(() => {
    if (place || manual || query.trim().length < 2) return;
    const ctrl = new AbortController();
    const id = setTimeout(() => {
      fetch(`/api/places?q=${encodeURIComponent(query.trim())}`, { signal: ctrl.signal })
        .then((r) => r.json()).then((d: { places: Place[] }) => setResults(d.places)).catch(() => {});
    }, 200);
    return () => { clearTimeout(id); ctrl.abort(); };
  }, [query, place, manual]);

  function submit() {
    setError("");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return setError("Enter the date as YYYY-MM-DD, for example 1990-05-04.");
    if (!/^\d{1,2}:\d{2}(:\d{2})?$/.test(time)) return setError("Enter the time as HH:MM in 24-hour form, for example 06:30 or 18:45.");
    let loc: { place: string; latitude: number; longitude: number; timeZone: string };
    if (manual) {
      const la = Number(lat), lo = Number(lon);
      if (!(Math.abs(la) <= 90) || lat === "") return setError("Latitude must be between -90 and 90 (north positive).");
      if (!(Math.abs(lo) <= 180) || lon === "") return setError("Longitude must be between -180 and 180 (east positive).");
      loc = { place: `${la.toFixed(4)}, ${lo.toFixed(4)}`, latitude: la, longitude: lo, timeZone: tz.trim() };
    } else {
      if (!place) return setError("Pick the birth place from the list, or enter coordinates.");
      loc = { place: `${place.name}, ${place.region || place.country}`, latitude: place.latitude, longitude: place.longitude, timeZone: place.timeZone };
    }
    router.push({ pathname: "/chart", params: { name: name.trim(), date, time, ...loc, latitude: String(loc.latitude), longitude: String(loc.longitude) } });
  }

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Card>
        <Heading>Birth details</Heading>
        <Field label="Name" value={name} onChangeText={setName} placeholder="Optional" autoComplete="name" />
        <View style={styles.pair}>
          <View style={{ flex: 1 }}><Field label="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} placeholder="1990-05-04" inputMode="numeric" /></View>
          <View style={{ flex: 1 }}><Field label="Time (24-hour)" value={time} onChangeText={setTime} placeholder="06:30" inputMode="numeric" /></View>
        </View>

        {!manual ? (
          <View style={styles.field}>
            <Text style={styles.label}>Birth place</Text>
            {place ? (
              <Pressable onPress={() => { setPlace(null); setQuery(""); }} style={styles.chosen} accessibilityRole="button">
                <Text style={styles.chosenName}>{place.name}, {place.region ? `${place.region}, ` : ""}{place.country}</Text>
                <Muted>{place.latitude.toFixed(2)}°, {place.longitude.toFixed(2)}° · {place.timeZone} · tap to change</Muted>
              </Pressable>
            ) : (
              <TextInput value={query} onChangeText={setQuery} placeholder="Start typing a city" placeholderTextColor={colors.muted} style={styles.input} />
            )}
            {(place || manual || query.trim().length < 2 ? [] : results).map((p) => (
              <Pressable key={`${p.name}-${p.latitude}`} onPress={() => { setPlace(p); setResults([]); }} style={styles.result} accessibilityRole="button">
                <Text style={styles.resultName}>{p.name}</Text>
                <Muted>{[p.region, p.country].filter(Boolean).join(", ")}</Muted>
              </Pressable>
            ))}
          </View>
        ) : (
          <>
            <View style={styles.pair}>
              <View style={{ flex: 1 }}><Field label="Latitude (N +)" value={lat} onChangeText={setLat} placeholder="25.5941" inputMode="decimal" /></View>
              <View style={{ flex: 1 }}><Field label="Longitude (E +)" value={lon} onChangeText={setLon} placeholder="85.1376" inputMode="decimal" /></View>
            </View>
            <Field label="Time zone" value={tz} onChangeText={setTz} placeholder="Asia/Kolkata" autoCapitalize="none" />
          </>
        )}
        <Pressable onPress={() => setManual(!manual)} accessibilityRole="button">
          <Text style={styles.link}>{manual ? "Search for a city instead" : "Can't find the place? Enter coordinates"}</Text>
        </Pressable>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button title="Make kundli" onPress={submit} />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: space(4), gap: space(4), maxWidth: 560, width: "100%", alignSelf: "center" },
  field: { gap: space(1.5) },
  pair: { flexDirection: "row", gap: space(3) },
  label: { fontSize: 13, fontWeight: "600", color: colors.muted },
  input: { borderWidth: 1, borderColor: colors.line, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, color: colors.text, backgroundColor: "#fff" },
  result: { paddingVertical: 8, paddingHorizontal: 4, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  resultName: { fontSize: 15, color: colors.text, fontWeight: "600" },
  chosen: { borderWidth: 1, borderColor: colors.accent, borderRadius: 8, padding: 10, backgroundColor: colors.accentSoft, gap: 2 },
  chosenName: { fontSize: 15, fontWeight: "700", color: colors.text },
  link: { color: colors.accent, fontSize: 14, fontWeight: "600" },
  error: { color: "#B91C1C", fontSize: 14 },
});
