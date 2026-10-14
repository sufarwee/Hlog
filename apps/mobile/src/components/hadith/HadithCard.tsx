// การ์ดย่อสำหรับหน้ารายการ (ประจำวัน / สุ่ม / ตามอารมณ์) — แตะเพื่อเปิดอ่านเต็ม · v2: ป้ายทอง อาหรับอุษมานี ชื่อเรื่องตัวหนา
import React, { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import type { HadithView } from "@hlog/core";
import { Ar, DecoIcon, Pill, Surface, T } from "@/components/ui";
import { GradeBadge } from "./GradeBadge";
import { useRepo } from "@/data/HadithProvider";
import { useTheme } from "@/theme/ThemeProvider";

export function HadithCard({ id, label, hero }: { id: number; label?: string; hero?: boolean }) {
  const { repo } = useRepo();
  const router = useRouter();
  const { theme } = useTheme();
  const [h, setH] = useState<HadithView | null>(null);
  useEffect(() => { let on = true; void repo.getHadith(id).then((v) => on && setH(v)); return () => { on = false; }; }, [id, repo]);
  if (!h) return <Surface style={{ height: hero ? 220 : 160 }} />;
  const title = h.local?.title ?? h.en?.title ?? null;
  return (
    <Pressable onPress={() => router.push(`/hadith/${h.id}`)} accessibilityRole="button">
      {({ pressed }) => (
        <Surface style={{ padding: hero ? 22 : 18, gap: 12, opacity: pressed ? 0.85 : 1 }}>
          <Ar size={hero ? 26 : 22} style={{ lineHeight: hero ? 52 : 44 }}>{(h.matnAr ?? h.textAr).length > 220 ? (h.matnAr ?? h.textAr).slice(0, 220) + " …" : (h.matnAr ?? h.textAr)}</Ar>
          {title ? <T size={hero ? 19 : 17} weight="700" numberOfLines={3}>{title}</T> : null}
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 }}>
              <DecoIcon name="book-outline" size={14} color={theme.textMuted} />
              <T size={13} muted numberOfLines={1} style={{ flexShrink: 1 }}>{h.hadithNo ? `${h.collectionName.th} · ${h.hadithNo}` : h.refLabel}</T>
            </View>
            <GradeBadge grade={h.grade} size="sm" />
          </View>
          {label ? <Pill icon="sparkles-outline">{label}</Pill> : null}
        </Surface>
      )}
    </Pressable>
  );
}
