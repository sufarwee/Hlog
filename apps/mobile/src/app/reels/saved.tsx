// Reels ของฉัน: สไลด์ที่เก็บไว้ (พร้อมโน้ตและลายเส้นวาด) เรียงจากล่าสุด — ทบทวนได้ · แตะเปิดบทเต็ม
import React, { useCallback, useState } from "react";
import { Alert, FlatList, Pressable, useWindowDimensions, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import type { ReelRow } from "@hlog/core";
import { Button, DecoIcon, HeaderBar, Screen, Surface, T, CONTENT_MAX } from "@/components/ui";
import { ReelCanvas, parseStrokes } from "@/components/ReelCanvas";
import { useUserData } from "@/data/UserDataProvider";
import { useTheme } from "@/theme/ThemeProvider";

export default function SavedReels() {
  const router = useRouter();
  const ud = useUserData();
  const { theme } = useTheme();
  const { width } = useWindowDimensions();
  const [rows, setRows] = useState<ReelRow[]>([]);
  const colW = (Math.min(width, CONTENT_MAX) - 40 - 12) / 2, colH = Math.round(colW * 1.35);
  const load = useCallback(() => { void ud.listReels().then(setRows); }, [ud]);
  useFocusEffect(load);

  return (
    <Screen>
      <FlatList data={rows} numColumns={2} keyExtractor={(r) => r.id} columnWrapperStyle={{ gap: 12 }} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48, gap: 12 }}
        ListHeaderComponent={<View style={{ gap: 6, paddingBottom: 6 }}><HeaderBar title="Reels ของฉัน" /><T size={14} muted>{rows.length ? `${rows.length} สไลด์ที่เก็บไว้ · แตะเพื่อเปิดบทเต็ม` : ""}</T></View>}
        ListEmptyComponent={<Surface style={{ padding: 20, gap: 10 }}><T weight="700">ยังไม่มีสไลด์ที่เก็บไว้</T><T muted>เปิด Reels แล้วกดปุ่มที่คั่นหน้าข้างขวาเพื่อเก็บวลีที่อยากจำ จดโน้ตหรือวาดทับได้</T><Button title="เปิด Reels วันนี้" variant="primary" icon="play" onPress={() => router.replace("/reels")} /></Surface>}
        renderItem={({ item: r }) => (
          <Pressable onPress={() => router.push(`/hadith/${r.hadithId}`)} accessibilityRole="button" accessibilityLabel={`สไลด์ ${r.text}${r.note ? ` โน้ต ${r.note}` : ""}`} style={{ width: colW }}>
            <Surface radius={20} style={{ width: colW, height: colH, padding: 14, justifyContent: "center" }}>
              <T size={16} weight="600" style={{ textAlign: "center" }} numberOfLines={7}>{r.text}</T>
              {r.drawing ? <ReelCanvas width={colW} height={colH} strokes={parseStrokes(r.drawing)} scale={0.5} /> : null}
              {r.note ? <View style={{ position: "absolute", left: 10, bottom: 8, right: 52 }}><T size={12} muted numberOfLines={2}>{r.note}</T></View> : null}
              <Pressable onPress={() => Alert.alert("เอาออกจาก Reels ของฉัน", "ลบสไลด์นี้พร้อมโน้ตและลายเส้นไหม?", [{ text: "ยกเลิก", style: "cancel" }, { text: "ลบ", style: "destructive", onPress: async () => { await ud.removeReel(r.hadithId, r.slide); load(); } }])}
                accessibilityRole="button" accessibilityLabel="ลบสไลด์นี้" hitSlop={4} style={{ position: "absolute", right: 0, bottom: 0, width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
                <DecoIcon name="trash-outline" size={18} color={theme.textMuted} />
              </Pressable>
            </Surface>
          </Pressable>
        )}
      />
    </Screen>
  );
}
