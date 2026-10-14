// ข้อความหะดีษสั้นสำหรับแบบทดสอบ: อาหรับ (บล็อกแยก ขวา→ซ้าย) + คำแปล (ย่อได้) + แถบเตือนแบบกะทัดรัด (D-017)
import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { Ar, NoticeBanner, Surface, T } from "@/components/ui";
import { useTheme } from "@/theme/ThemeProvider";

export function Snippet({ ar, text, arSize = 22, compact }: { ar: string; text?: string | null; arSize?: number; compact?: boolean }) {
  const { theme } = useTheme();
  const [open, setOpen] = useState(!compact);
  return (
    <Surface style={{ padding: 16, gap: 10 }}>
      <Ar size={arSize} style={{ lineHeight: arSize * 1.9 }}>{!open && ar.length > 140 ? ar.slice(0, 140) + " …" : ar}</Ar>
      {text ? (<>
        <NoticeBanner level="soft" compact />
        <T size={15} numberOfLines={open ? undefined : 3}>{text}</T>
        {compact && <Pressable onPress={() => setOpen(!open)} hitSlop={12} accessibilityRole="button" accessibilityLabel={open ? "ย่อข้อความ" : "อ่านข้อความต่อ"}><T size={13} weight="700" style={{ color: theme.accent }}>{open ? "ย่อ" : "อ่านต่อ"}</T></Pressable>}
      </>) : null}
    </Surface>
  );
}
