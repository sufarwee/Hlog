// อ่านตามเล่ม (1/3): รายการ 6 คัมภีร์ — เล่ม → เล่มย่อย → หะดีษ
import React, { useEffect, useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import type { BookInfo } from "@hlog/core";
import { Ar, DecoIcon, HeaderBar, Screen, Surface, T } from "@/components/ui";
import { useRepo } from "@/data/HadithProvider";
import { useTheme } from "@/theme/ThemeProvider";

export default function Browse() {
  const router = useRouter();
  const { repo } = useRepo();
  const { theme } = useTheme();
  const [books, setBooks] = useState<BookInfo[]>([]);
  useEffect(() => { void repo.books().then(setBooks); }, [repo]);
  const partial = books.some((b) => b.present < b.total * 0.9);
  return (
    <Screen>
      <FlatList data={books} keyExtractor={(b) => b.id} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48, gap: 12 }}
        ListHeaderComponent={<View style={{ gap: 6, paddingBottom: 6 }}>
          <HeaderBar title="อ่านตามเล่ม" />
          <T muted size={14}>เลือกคัมภีร์ แล้วเลือกเล่มย่อยเพื่อดูหะดีษตามเลข</T>
          {partial && <T size={13} style={{ color: theme.warn }}>ตอนนี้ในเครื่องมีเฉพาะหะดีษชุดคัดสรร — ดาวน์โหลด "หะดีษครบทุกบท" ที่แท็บ ฉัน → ข้อมูลเสริม เพื่ออ่านครบ</T>}
        </View>}
        renderItem={({ item: b }) => (
          <Pressable onPress={() => router.push(`/browse/${b.id}`)} accessibilityRole="button" accessibilityLabel={`${b.nameTh} ในเครื่อง ${b.present} จาก ${b.total} บท`}>
            {({ pressed }) => (
              <Surface style={{ padding: 18, gap: 8, opacity: pressed ? 0.85 : 1 }}>
                <Ar size={26}>{b.nameAr}</Ar>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <T weight="700">{b.nameTh}</T>
                    <T size={13} muted>{b.present >= b.total ? `${b.total.toLocaleString("th-TH")} บท` : `ในเครื่อง ${b.present.toLocaleString("th-TH")} จาก ${b.total.toLocaleString("th-TH")} บท`}</T>
                  </View>
                  <DecoIcon name="chevron-forward" size={20} color={theme.textMuted} />
                </View>
              </Surface>
            )}
          </Pressable>
        )}
      />
    </Screen>
  );
}
