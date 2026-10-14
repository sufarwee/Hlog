import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Tabs, Redirect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/theme/ThemeProvider";
import { useApp } from "@/state/app";
import { Surface } from "@/components/ui";
import { uiFont } from "@/theme/fonts";

// 4 แท็บเท่านั้น (D-015): อ่าน · ทดสอบ · คลัง · ฉัน — แถบเมนูลอยทรงแคปซูล (กระจกในธีมกระจก) แบบ iOS (D-033)
// คำว่า "เล่น" เจ้าของไม่ต้องการ → ใช้ "ทดสอบ" (2026-10-15)
const TABS: Record<string, { title: string; icon: keyof typeof Ionicons.glyphMap; iconOn: keyof typeof Ionicons.glyphMap }> = {
  read: { title: "อ่าน", icon: "book-outline", iconOn: "book" },
  play: { title: "ทดสอบ", icon: "school-outline", iconOn: "school" },
  library: { title: "คลัง", icon: "bookmarks-outline", iconOn: "bookmarks" },
  me: { title: "ฉัน", icon: "person-circle-outline", iconOn: "person-circle" },
};

type BarProps = { state: { index: number; routes: Array<{ key: string; name: string }> }; navigation: { navigate: (name: string) => void } };
function FloatingTabBar({ state, navigation }: BarProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 16, right: 16, bottom: Math.max(insets.bottom, 12) }}>
      <Surface radius={36} style={{ flexDirection: "row", padding: 6, gap: 4, shadowColor: "#000", shadowOpacity: 0.18, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 8 }}>
        {state.routes.map((r, i) => {
          const tab = TABS[r.name]; if (!tab) return null;
          const on = state.index === i;
          return (
            <Pressable key={r.key} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={tab.title}
              onPress={() => { if (!on) navigation.navigate(r.name); }}
              style={{ flex: 1, height: 58, borderRadius: 30, alignItems: "center", justifyContent: "center", gap: 2, backgroundColor: on ? theme.accent + "26" : "transparent" }}>
              <Ionicons name={on ? tab.iconOn : tab.icon} size={22} color={on ? theme.accent : theme.textMuted} />
              <Text style={{ fontSize: 12, fontFamily: uiFont(on ? "700" : "500"), color: on ? theme.accent : theme.textMuted }}>{tab.title}</Text>
            </Pressable>
          );
        })}
      </Surface>
    </View>
  );
}

export default function TabsLayout() {
  const { ready, onboarding } = useApp();
  if (ready && onboarding.step !== "done") return <Redirect href="/" />;
  return (
    <Tabs tabBar={(p) => <FloatingTabBar {...(p as unknown as BarProps)} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: "transparent" } }}>
      <Tabs.Screen name="read" options={{ title: "อ่าน" }} />
      <Tabs.Screen name="play" options={{ title: "ทดสอบ" }} />
      <Tabs.Screen name="library" options={{ title: "คลัง" }} />
      <Tabs.Screen name="me" options={{ title: "ฉัน" }} />
    </Tabs>
  );
}
