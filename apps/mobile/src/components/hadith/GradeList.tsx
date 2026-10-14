// เกรดจากผู้ตรวจแต่ละท่าน (D-025): "เศาะฮีห์ — อิมามอัล-บุคอรีย์ (Imam al-Bukhari)"
// ผู้รู้เห็นต่าง → แสดงทุกท่านทันที · เห็นตรงกัน → พับไว้ (แตะป้ายเกรดเพื่อดู)
import React from "react";
import { View } from "react-native";
import type { GradeView } from "@hlog/core";
import { Card, T } from "@/components/ui";
import { useTheme } from "@/theme/ThemeProvider";

export const personLabel = (g: GradeView) => {
  const local = [g.who.title, g.who.name].filter(Boolean).join(" ");
  const en = [g.who.titleEn, g.who.nameEn].filter(Boolean).join(" ");
  return local === en ? local : `${local} (${en})`;
};

export function GradeList({ grades, title }: { grades: GradeView[]; title?: string }) {
  const { theme } = useTheme();
  return (
    <Card style={{ gap: 8, padding: 12 }}>
      {title ? <T size={14} weight="700">{title}</T> : null}
      {grades.map((g) => {
        const ok = g.gradeNorm === "sahih" || g.gradeNorm === "hasan";
        return (
          <View key={g.graderId} style={{ flexDirection: "row", gap: 8, alignItems: "flex-start" }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, marginTop: 8, backgroundColor: ok ? theme.ok : theme.warn }} />
            <T size={15} style={{ flex: 1 }}>
              <T size={15} weight="700" style={{ color: ok ? theme.ok : theme.warn }}>{g.gradeLocal}</T>
              {"  —  "}{personLabel(g)}
            </T>
          </View>
        );
      })}
    </Card>
  );
}
