import { Stack } from "expo-router";
import { colors } from "@/lib/theme";

export default function RootLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.accent,
        headerTitleStyle: { color: colors.text, fontWeight: "700" },
        contentStyle: { backgroundColor: colors.bg },
      }}>
      <Stack.Screen name="index" options={{ title: "New kundli" }} />
      <Stack.Screen name="chart" options={{ title: "Kundli" }} />
    </Stack>
  );
}
