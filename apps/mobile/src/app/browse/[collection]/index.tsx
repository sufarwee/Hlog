// อ่านตามเล่ม (2/3): เล่มย่อยของคัมภีร์ (เลขเล่ม + ชื่ออังกฤษตามต้นฉบับ) + ไปที่เลขหะดีษ
import React, { useEffect, useState } from "react";
import { FlatList, Pressable, TextInput, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { hadithId, type BookInfo, type SectionInfo } from "@hlog/core";
import { Button, DecoIcon, HeaderBar, Screen, Surface, T } from "@/components/ui";
import { useRepo } from "@/data/HadithProvider";
import { useTheme } from "@/theme/ThemeProvider";

export default function Sections() {
  const { collection } = useLocalSearchParams<{ collection: string }>();
  const router = useRouter();
  const { repo } = useRepo();
  const { theme } = useTheme();
  const [book, setBook] = useState<BookInfo | null>(null);
  const [rows, setRows] = useState<SectionInfo[]>([]);
  const [no, setNo] = useState("");
  const [miss, setMiss] = useState(false);
  useEffect(() => { void repo.books().then((b) => setBook(b.find((x) => x.id === collection) ?? null)); void repo.sections(String(collection)).then(setRows); }, [repo, collection]);

  async function jump() {
    const id = hadithId(collection as never, no.trim());
    if (await repo.getHadith(id)) { setMiss(false); router.push(`/hadith/${id}`); } else setMiss(true);
  }
  return (
    <Screen>
      <FlatList data={rows} keyExtractor={(s) => String(s.bookNo)} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48, gap: 10 }} initialNumToRender={14}
        ListHeaderComponent={<View style={{ gap: 12, paddingBottom: 8 }}>
          <HeaderBar title={book?.nameTh ?? ""} />
          <Surface style={{ padding: 14, gap: 8 }}>
            <T size={14} weight="700">ไปที่เลขหะดีษ</T>
            <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
              <TextInput value={no} onChangeText={(t) => { setNo(t); setMiss(false); }} keyboardType="numbers-and-punctuation" placeholder="เช่น 1" placeholderTextColor={theme.textMuted} accessibilityLabel="เลขหะดีษ"
                onSubmitEditing={() => void jump()} style={{ flex: 1, color: theme.text, fontSize: 17, borderBottomWidth: 1, borderColor: theme.line, paddingVertical: 8 }} />
              <Button title="ไป" variant="primary" disabled={!no.trim()} onPress={() => void jump()} />
            </View>
            {miss && <T size={13} style={{ color: theme.warn }}>ยังไม่มีบทนี้ในเครื่อง — ดาวน์โหลด "หะดีษครบทุกบท" ที่แท็บ ฉัน</T>}
          </Surface>
          <T size={13} muted>ชื่อเล่มย่อยเป็นภาษาอังกฤษตามต้นฉบับของแหล่งข้อมูล (ยังไม่มีชื่อภาษาไทย)</T>
        </View>}
        renderItem={({ item: s }) => (
          <Pressable onPress={() => router.push(`/browse/${collection}/${s.bookNo}`)} accessibilityRole="button" accessibilityLabel={`เล่มย่อยที่ ${s.bookNo} ${s.nameEn} ในเครื่อง ${s.present} จาก ${s.total} บท`}>
            {({ pressed }) => (
              <Surface radius={18} style={{ padding: 14, flexDirection: "row", alignItems: "center", gap: 12, opacity: pressed ? 0.85 : 1 }}>
                <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: theme.accent + "1F", alignItems: "center", justifyContent: "center" }}>
                  <T size={s.bookNo > 99 ? 13 : 15} weight="800" style={{ color: theme.accent }}>{s.bookNo === 0 ? "–" : s.bookNo}</T>
                </View>
                <View style={{ flex: 1 }}>
                  <T weight="600" numberOfLines={2}>{s.bookNo === 0 ? "ไม่ระบุเล่มย่อยในแหล่งข้อมูล" : s.nameEn}</T>
                  <T size={13} muted>{s.present >= s.total ? `${s.total} บท` : `ในเครื่อง ${s.present} จาก ${s.total} บท`}</T>
                </View>
                <DecoIcon name="chevron-forward" size={18} color={theme.textMuted} />
              </Surface>
            )}
          </Pressable>
        )}
      />
    </Screen>
  );
}
