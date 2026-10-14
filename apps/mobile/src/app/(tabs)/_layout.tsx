import React from "react";
import { Platform, Pressable, Text, useWindowDimensions, View } from "react-native";
import { Tabs, Redirect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/theme/ThemeProvider";
import { useApp } from "@/state/app";
import { DecoIcon, MIN_TOUCH, Surface } from "@/components/ui";
import { uiFont } from "@/theme/fonts";

// 4 แท็บเท่านั้น (D-015): อ่าน · ทดสอบ · คลัง · ฉัน (ห้ามคำว่า "เล่น")
// นำทางแยกตามระบบ (audit 2026-10-15): iPhone = แถบแคปซูลลอยแบบกระจก · Android = Material 3 NavigationBar (จอแคบ) / NavigationRail (จอกว้าง)
const TABS: Record<string, { title: string; icon: keyof typeof Ionicons.glyphMap; iconOn: keyof typeof Ionicons.glyphMap }> = {
  read: { title: "อ่าน", icon: "book-outline", iconOn: "book" },
  play: { title: "ทดสอบ", icon: "school-outline", iconOn: "school" },
  library: { title: "คลัง", icon: "bookmarks-outline", iconOn: "bookmarks" },
  me: { title: "ฉัน", icon: "person-circle-outline", iconOn: "person-circle" },
};
type BarProps = { state: { index: number; routes: Array<{ key: string; name: string }> }; navigation: { navigate: (name: string) => void } };
const RAIL = 88;

function PillBar({ state, navigation }: BarProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 16, right: 16, bottom: Math.max(insets.bottom, 12), alignItems: "center" }}>
      <Surface blur radius={36} style={{ flexDirection: "row", padding: 6, gap: 4, width: "100%", maxWidth: 520, shadowColor: "#000", shadowOpacity: 0.18, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 8 }}>
        {state.routes.map((r, i) => {
          const tab = TABS[r.name]; if (!tab) return null;
          const on = state.index === i;
          return (
            <Pressable key={r.key} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={tab.title}
              onPress={() => { if (!on) navigation.navigate(r.name); }}
              style={{ flex: 1, height: 58, borderRadius: 30, alignItems: "center", justifyContent: "center", gap: 2, backgroundColor: on ? theme.accent + "26" : "transparent" }}>
              <DecoIcon name={on ? tab.iconOn : tab.icon} size={22} color={on ? theme.accent : theme.textMuted} />
              <Text maxFontSizeMultiplier={1.2} style={{ fontSize: 12, fontFamily: uiFont(on ? "700" : "500"), color: on ? theme.accent : theme.textMuted }}>{tab.title}</Text>
            </Pressable>
          );
        })}
      </Surface>
    </View>
  );
}

/** Material 3 NavigationBar: แถบเรียบชิดล่าง · ตัวบ่งชี้เม็ดยาหลังไอคอน · ป้ายชื่อใต้ไอคอนเสมอ */
function MaterialBar({ state, navigation }: BarProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: theme.surface, borderTopWidth: 1, borderTopColor: theme.line, paddingBottom: insets.bottom, flexDirection: "row", minHeight: 80 }}>
      {state.routes.map((r, i) => {
        const tab = TABS[r.name]; if (!tab) return null;
        const on = state.index === i;
        return (
          <Pressable key={r.key} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={tab.title}
            android_ripple={{ color: theme.accent + "26" }} onPress={() => { if (!on) navigation.navigate(r.name); }}
            style={{ flex: 1, minHeight: 80, alignItems: "center", justifyContent: "center", gap: 4 }}>
            <View style={{ width: 64, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: on ? theme.accent + "2E" : "transparent" }}>
              <DecoIcon name={on ? tab.iconOn : tab.icon} size={24} color={on ? theme.accent : theme.textMuted} />
            </View>
            <Text maxFontSizeMultiplier={1.2} style={{ fontSize: 12, fontFamily: uiFont(on ? "700" : "500"), color: on ? theme.text : theme.textMuted }}>{tab.title}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Material 3 NavigationRail (จอกว้าง ≥600dp): แถบแนวตั้งชิดซ้าย */
function MaterialRail({ state, navigation }: BarProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: RAIL, backgroundColor: theme.surface, borderRightWidth: 1, borderRightColor: theme.line, paddingTop: insets.top + 24, gap: 12, alignItems: "center" }}>
      {state.routes.map((r, i) => {
        const tab = TABS[r.name]; if (!tab) return null;
        const on = state.index === i;
        return (
          <Pressable key={r.key} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={tab.title}
            android_ripple={{ color: theme.accent + "26" }} onPress={() => { if (!on) navigation.navigate(r.name); }}
            style={{ width: RAIL - 8, minHeight: MIN_TOUCH + 28, alignItems: "center", justifyContent: "center", gap: 4 }}>
            <View style={{ width: 56, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: on ? theme.accent + "2E" : "transparent" }}>
              <DecoIcon name={on ? tab.iconOn : tab.icon} size={24} color={on ? theme.accent : theme.textMuted} />
            </View>
            <Text maxFontSizeMultiplier={1.2} style={{ fontSize: 12, fontFamily: uiFont(on ? "700" : "500"), color: on ? theme.text : theme.textMuted }}>{tab.title}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  const { ready, onboarding } = useApp();
  const { width } = useWindowDimensions();
  const android = Platform.OS === "android", rail = android && width >= 600;
  if (ready && onboarding.step !== "done") return <Redirect href="/" />;
  const Bar = android ? (rail ? MaterialRail : MaterialBar) : PillBar;
  return (
    <Tabs tabBar={(p) => <Bar {...(p as unknown as BarProps)} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: "transparent", paddingLeft: rail ? RAIL : 0 } }}>
      <Tabs.Screen name="read" options={{ title: "อ่าน" }} />
      <Tabs.Screen name="play" options={{ title: "ทดสอบ" }} />
      <Tabs.Screen name="library" options={{ title: "คลัง" }} />
      <Tabs.Screen name="me" options={{ title: "ฉัน" }} />
    </Tabs>
  );
}
