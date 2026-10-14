import React from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { gamesByCategory } from "@hlog/core";
import { PageTitle, Screen, Surface, T, TAB_SPACE } from "@/components/ui";
import { useTheme } from "@/theme/ThemeProvider";

// แท็บ "ทดสอบ" (ห้ามใช้คำว่า "เล่น" — ui-v2-brief.md) แบ่งหมวดจากทะเบียน (core/games.ts) — เพิ่มรายการใหม่ไม่ต้องแก้ไฟล์นี้
const ROUTE: Record<string, string> = { quiz: "/quiz", flashcard: "/cards", puzzle: "/puzzle", spotdiff: "/spotdiff" };
const ICON: Record<string, keyof typeof Ionicons.glyphMap> = { quiz: "checkbox-outline", flashcard: "albums-outline", puzzle: "grid-outline", spotdiff: "search-outline", crossword: "apps-outline" };
const SUB: Record<string, string> = { quiz: "10 ข้อ · 3 ระดับ", flashcard: "ใบ้คำศัพท์ ลองแปลเอง แล้วดูเฉลย · ฝึกฟังและออกเสียง", puzzle: "ต่อภาพประวัติศาสตร์อิสลาม แบบสลับช่องหรือจิ๊กซอว์", spotdiff: "หาจุดที่ภาพสองใบต่างกัน แล้วอ่านเรื่องราวของภาพ" };

export default function TestTab() {
  const router = useRouter();
  const { theme } = useTheme();
  const groups = gamesByCategory(2);   // เฟส 1-2 (เฟส 2 ติดป้าย "เร็วๆ นี้")
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: TAB_SPACE, gap: 26 }}>
        <PageTitle title="ทดสอบ" subtitle="ทบทวนความรู้หะดีษทีละน้อย ทุกวัน" />
        {groups.map((g) => (
          <View key={g.category} style={{ gap: 12 }}>
            <View>
              <T size={19} weight="700">{g.th}</T>
              <T size={14} muted>{g.hint.th}</T>
            </View>
            {g.items.map((it) => {
              const route = ROUTE[it.id], ready = it.phase === 1 && !!route;
              return (
                <Pressable key={it.id} disabled={!ready} onPress={() => router.push(route as never)} accessibilityRole="button">
                  {({ pressed }) => (
                    <Surface style={{ padding: 16, flexDirection: "row", alignItems: "center", gap: 14, opacity: !ready ? 0.5 : pressed ? 0.85 : 1 }}>
                      <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: theme.accent + "1F", alignItems: "center", justifyContent: "center" }}>
                        <Ionicons name={ICON[it.id] ?? "sparkles-outline"} size={26} color={theme.accent} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <T weight="700">{it.name.th}</T>
                        <T size={14} muted>{ready ? SUB[it.id] ?? "" : "เร็วๆ นี้"}</T>
                      </View>
                      {ready && <Ionicons name="chevron-forward" size={20} color={theme.textMuted} />}
                    </Surface>
                  )}
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}
