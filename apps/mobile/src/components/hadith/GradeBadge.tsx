import React from "react";
import { View } from "react-native";
import { T } from "@/components/ui";
import { useTheme } from "@/theme/ThemeProvider";

// สี: ok = ซอฮีฮฺ/ฮะซัน · warn = ดะอีฟ/เกรดต่างกัน/ไม่ระบุ (ห้ามใช้สองสีนี้ตกแต่ง)
// สะกดตาม HadeethEnc ภาษาไทย (แหล่งคำแปลที่แสดงในหน้าเดียวกัน — เราแก้ข้อความเขาไม่ได้ จึงปรับฝั่งเราให้ตรง) · D-024
const LABEL: Record<string, string> = { sahih: "เศาะฮีห์", hasan: "หะซัน", daif: "เฎาะอีฟ (อ่อน)", mawdu: "เมาฎูอ์ (ปลอม)", mixed: "ผู้รู้ให้เกรดต่างกัน", unknown: "ไม่ระบุเกรด" };
export function GradeBadge({ grade, size = "md" }: { grade: string | null; size?: "sm" | "md" }) {
  const { theme } = useTheme();
  const g = grade ?? "unknown";
  const color = g === "sahih" || g === "hasan" ? theme.ok : theme.warn;
  return (
    <View accessibilityLabel={`เกรด ${LABEL[g] ?? g}`} style={{ borderColor: color, borderWidth: 1.2, backgroundColor: color + "1A", borderRadius: 999, paddingHorizontal: size === "sm" ? 10 : 14, paddingVertical: size === "sm" ? 3 : 6, alignSelf: "flex-start" }}>
      <T size={size === "sm" ? 13 : 15} weight="700" style={{ color }}>{LABEL[g] ?? g}</T>
    </View>
  );
}
