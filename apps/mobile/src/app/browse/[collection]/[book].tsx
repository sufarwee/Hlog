// อ่านตามเล่ม (3/3): หะดีษในเล่มย่อย เรียงตามเลข (โหลดต่อเมื่อเลื่อนถึงท้าย)
import React, { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import type { HadithRow, SectionInfo } from "@hlog/core";
import { Ar, HeaderBar, Screen, Surface, T } from "@/components/ui";
import { GradeBadge } from "@/components/hadith/GradeBadge";
import { useRepo } from "@/data/HadithProvider";
import { useTheme } from "@/theme/ThemeProvider";

const PAGE = 30;
export default function SectionHadithList() {
  const { collection, book } = useLocalSearchParams<{ collection: string; book: string }>();
  const router = useRouter();
  const { repo } = useRepo();
  const { theme } = useTheme();
  const bookNo = Number(book);
  const [sec, setSec] = useState<SectionInfo | null>(null);
  const [rows, setRows] = useState<HadithRow[]>([]);
  const [done, setDone] = useState(false);
  const more = useCallback(async (from: number) => {
    const next = await repo.sectionHadith(String(collection), bookNo, PAGE, from);
    setRows((r) => (from === 0 ? next : [...r, ...next])); if (next.length < PAGE) setDone(true);
  }, [repo, collection, bookNo]);
  useEffect(() => { setRows([]); setDone(false); void more(0); void repo.sections(String(collection)).then((s) => setSec(s.find((x) => x.bookNo === bookNo) ?? null)); }, [more, repo, collection, bookNo]);

  return (
    <Screen>
      <FlatList data={rows} keyExtractor={(r) => String(r.id)} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48, gap: 10 }}
        onEndReachedThreshold={0.6} onEndReached={() => { if (!done && rows.length) void more(rows.length); }} initialNumToRender={10}
        ListHeaderComponent={<View style={{ gap: 6, paddingBottom: 8 }}>
          <HeaderBar title={sec ? (sec.bookNo === 0 ? "ไม่ระบุเล่มย่อย" : `เล่มย่อยที่ ${sec.bookNo}`) : ""} />
          {sec && sec.bookNo !== 0 && <T weight="600">{sec.nameEn}</T>}
          {sec && sec.present < sec.total && <T size={13} style={{ color: theme.warn }}>ในเครื่อง {sec.present} จาก {sec.total} บท — ดาวน์โหลด "หะดีษครบทุกบท" ที่แท็บ ฉัน เพื่อดูครบ</T>}
        </View>}
        ListEmptyComponent={done ? <T muted>ยังไม่มีหะดีษของเล่มย่อยนี้ในเครื่อง — ดาวน์โหลด "หะดีษครบทุกบท" ที่แท็บ ฉัน → ข้อมูลเสริม</T> : null}
        renderItem={({ item: r }) => (
          <Pressable onPress={() => router.push(`/hadith/${r.id}`)} accessibilityRole="button" accessibilityLabel={`หะดีษที่ ${r.hadithNo}`}>
            {({ pressed }) => (
              <Surface radius={18} style={{ padding: 14, gap: 8, opacity: pressed ? 0.85 : 1 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <T weight="700">หะดีษที่ {r.hadithNo}</T>
                  <GradeBadge grade={r.grade} size="sm" />
                </View>
                <Ar size={19} style={{ lineHeight: 36 }}>{`… ${r.ar}`}</Ar>
              </Surface>
            )}
          </Pressable>
        )}
      />
    </Screen>
  );
}
