// เรื่องราวประกอบภาพ (หลังเล่นจบ): ข้อความจาก Wikipedia ไม่แก้ไข + ที่มาของภาพ/ข้อความ (ผู้สร้าง สัญญาอนุญาต ลิงก์) ตามเงื่อนไข CC
import React from "react";
import { Linking, Pressable, View } from "react-native";
import { Surface, T } from "@/components/ui";
import type { HistoryItem } from "@/lib/history";
import { CAT_TH } from "@/lib/history";
import { useTheme } from "@/theme/ThemeProvider";

export function HistoryStory({ item }: { item: HistoryItem }) {
  const { theme } = useTheme();
  const link = (url: string, label: string) => <Pressable onPress={() => void Linking.openURL(url)} accessibilityRole="link" accessibilityLabel={label} hitSlop={6}><T size={12} style={{ color: theme.accent }}>{label}</T></Pressable>;
  return (
    <Surface style={{ padding: 18, gap: 10 }}>
      <T size={12} muted>{CAT_TH[item.cat]}</T>
      <T size={19} weight="700" accessibilityRole="header">{item.title_th}</T>
      <T selectable style={{ lineHeight: 27 }}>{item.text.extract}</T>
      {item.text.lang !== "th" ? <T size={12} muted>(ข้อความภาษาอังกฤษ — ยังไม่มีฉบับภาษาไทยในแหล่งที่มา)</T> : null}
      <View style={{ gap: 4, paddingTop: 4 }}>
        <T size={12} muted>ข้อความ: Wikipedia ({item.text.license})</T>{link(item.text.url, "อ่านบทความเต็ม")}
        <T size={12} muted>ภาพ: {item.image.author || "ไม่ระบุผู้สร้าง"} · {item.image.license}</T>{link(item.image.source_url, "ดูต้นฉบับภาพบน Wikimedia Commons")}
      </View>
    </Surface>
  );
}
