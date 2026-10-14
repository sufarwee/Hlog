// หน้าอ่านหะดีษ v2 (docs/design/ui-v2-brief.md, D-017/D-033): กรอบหัวคัมภีร์ · อาหรับตัวใหญ่บล็อกของตัวเอง + วงเลข · อังกฤษแตะคำได้ · คำแปลท้องถิ่นใต้แถบเตือน
import React, { useState } from "react";
import { Linking, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { HadithView, SourceRef } from "@hlog/core";
import { epochDay } from "@hlog/core";
import { Ar, Button, Card, NoticeBanner, Pill, Surface, T } from "@/components/ui";
import { Medallion, TitleFrame } from "@/components/ornament";
import { GradeBadge } from "./GradeBadge";
import { GradeList } from "./GradeList";
import { SelectableText } from "./SelectableText";
import { useTheme } from "@/theme/ThemeProvider";
import { kvGet, kvSet } from "@/lib/kv";
import { useUserData } from "@/data/UserDataProvider";

const LANG_NAME: Record<string, string> = { th: "ไทย", vi: "เวียดนาม", zh: "จีน", ja: "ญี่ปุ่น", km: "เขมร", my: "พม่า", ms: "มาเลย์", id: "อินโดนีเซีย", en: "อังกฤษ" };

function Section({ label, right }: { label: string; right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
      <T size={12} muted weight="700" style={{ letterSpacing: 1.2 }}>{label}</T>{right}
    </View>
  );
}

export function HadithReader({ h, langAvailable, wantLang }: { h: HadithView; langAvailable: boolean; wantLang: string }) {
  const { theme } = useTheme();
  const { width } = useWindowDimensions();
  const [hideEn, setHideEn] = useState(false);
  const [showEx, setShowEx] = useState(false);
  const [showIsnad, setShowIsnad] = useState(false);
  const [showGrades, setShowGrades] = useState(false);
  const ud = useUserData();
  const [saved, setSaved] = useState(false);
  const [hasCard, setHasCard] = useState(false);
  React.useEffect(() => { void ud.isBookmarked(h.id).then(setSaved); void ud.hasCard(h.id).then(setHasCard); }, [ud, h.id]);
  React.useEffect(() => { void kvGet("hideEn", false).then(setHideEn); }, []);
  const toggleEn = (v: boolean) => { setHideEn(v); void kvSet("hideEn", v); };
  const wide = width >= 700 && !!h.en && !hideEn;          // จอกว้าง: อาหรับ | อังกฤษ ซ้าย-ขวา (D-017)
  const divider = <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: theme.line }} />;

  const ar = (
    <View style={{ flex: wide ? 1 : undefined, gap: 6 }}>
      <Ar size={30}>{h.matnAr ?? h.textAr}</Ar>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <Medallion n={h.hadithNo ?? "•"} />
        {h.matnAr ? <T size={12} muted style={{ flex: 1 }}>ตัวบท · สายรายงานเต็มอยู่ด้านล่าง</T> : null}
      </View>
    </View>
  );
  const en = h.en && !hideEn && (
    <View style={{ flex: wide ? 1 : undefined, gap: 8 }}>
      <Section label="ENGLISH" right={<Pressable onPress={() => toggleEn(true)} hitSlop={10} accessibilityRole="button" accessibilityLabel="ซ่อนภาษาอังกฤษ"><Ionicons name="eye-off-outline" size={20} color={theme.textMuted} /></Pressable>} />
      <SelectableText text={h.en.text} lang="en" hadithId={h.id} />
    </View>
  );

  return (
    <View style={{ gap: 18 }}>
      <TitleFrame ar={h.collectionName.ar} th={h.collectionName.th} />

      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <Pill icon="book-outline">{h.hadithNo ? `หะดีษที่ ${h.hadithNo}` : h.refLabel}</Pill>
        <Pressable onPress={() => setShowGrades(!showGrades)} accessibilityRole="button" accessibilityHint="ดูเกรดจากผู้รู้แต่ละท่าน"><GradeBadge grade={h.grade} /></Pressable>
      </View>
      {h.grades.length > 0 && (h.grade === "mixed" || showGrades) && (
        <GradeList grades={h.grades} title={h.grade === "mixed" ? "ผู้รู้ให้เกรดต่างกัน" : undefined} />
      )}

      {wide ? <View style={{ flexDirection: "row", gap: 24 }}>{en}{ar}</View> : <>{ar}{h.en && !hideEn ? divider : null}{en}</>}
      {hideEn && h.en && <Button title="แสดงภาษาอังกฤษ" icon="eye-outline" variant="secondary" onPress={() => toggleEn(false)} />}

      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1 }}><Button title={saved ? "เก็บแล้ว" : "เก็บไว้"} icon={saved ? "bookmark" : "bookmark-outline"} variant={saved ? "primary" : "secondary"} onPress={async () => setSaved(await ud.toggleBookmark(h.id))} /></View>
        <View style={{ flex: 1 }}><Button title={hasCard ? "อยู่ในบัตรแล้ว" : "ทำเป็นบัตร"} icon="albums-outline" variant="secondary" disabled={hasCard} onPress={async () => { await ud.addCard(h.id, epochDay()); setHasCard(true); }} /></View>
      </View>

      {/* แถบแดงเหนือคำแปล — แสดงเสมอ ปิดไม่ได้ (D-017) */}
      <NoticeBanner level={h.local?.disclaimerLevel ?? "soft"} />
      {h.local ? (
        <View style={{ gap: 8 }}>
          <Section label={`คำแปลภาษา${LANG_NAME[h.local.lang] ?? h.local.lang}`} />
          <T size={18} weight="500" selectable style={{ lineHeight: 30 }}>{h.local.text}</T>
          <T size={12} muted>ที่มา: {h.sources.local?.name ?? h.local.sourceName}{h.local.attribution ? ` · ${h.local.attribution}` : ""}{h.local.gradeText ? ` · ${h.local.gradeText}` : ""}</T>
        </View>
      ) : (
        <Card><T muted>{langAvailable ? `ยังไม่มีคำแปลภาษา${LANG_NAME[wantLang] ?? wantLang}สำหรับบทนี้` : `ยังไม่ได้ดาวน์โหลดคำแปลภาษา${LANG_NAME[wantLang] ?? wantLang} — แสดงภาษาอังกฤษแทน`}</T></Card>
      )}

      {h.explanation && (
        <Surface style={{ padding: 16, gap: 10 }}>
          <Pressable onPress={() => setShowEx(!showEx)} accessibilityRole="button" style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <T weight="700">คำอธิบายหะดีษ</T><Ionicons name={showEx ? "chevron-up" : "chevron-down"} size={20} color={theme.textMuted} />
          </Pressable>
          {showEx && (<>
            <T selectable style={{ lineHeight: 28 }}>{h.explanation.text}</T>
            {h.explanation.hints.length > 0 && <View style={{ gap: 6 }}>
              <T weight="700" size={15}>ข้อคิด</T>
              {h.explanation.hints.map((x, i) => <T key={i} size={15}>• {x.trim()}</T>)}
            </View>}
            <T size={12} muted>คำอธิบายตามความเข้าใจของชาวสะลัฟและปราชญ์ร่วมสมัย · {h.explanation.scholar} · {h.explanation.work}</T>
            <Button title="เปิดต้นฉบับ" icon="open-outline" variant="text" onPress={() => void Linking.openURL(h.explanation!.refPage)} />
          </>)}
        </Surface>
      )}

      {h.topics.length > 0 && <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{h.topics.map((t) => <Pill key={t.id} icon="pricetag-outline">{t.name}</Pill>)}</View>}

      {h.matnAr && (
        <Surface style={{ padding: 16, gap: 10 }}>
          <Pressable onPress={() => setShowIsnad(!showIsnad)} accessibilityRole="button" style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <T weight="700">ข้อความอาหรับเต็ม (รวมสายรายงาน)</T><Ionicons name={showIsnad ? "chevron-up" : "chevron-down"} size={20} color={theme.textMuted} />
          </Pressable>
          {showIsnad && <Ar size={22}>{h.textAr}</Ar>}
        </Surface>
      )}

      {/* ที่มาของข้อมูลแต่ละชั้น — อ่านจากตาราง sources (D-031) · แตะเพื่อเปิดต้นฉบับ */}
      <View style={{ gap: 6, paddingHorizontal: 4 }}>
        <T size={12} muted weight="700" style={{ letterSpacing: 1.2 }}>ที่มาของข้อมูล</T>
        {([
          ["ตัวบทอาหรับ เลข และเกรด", h.sources.ar],
          ...(h.en ? [["คำแปลอังกฤษ", h.sources.en]] : []),
          ...(h.local ? [[`คำแปลภาษา${LANG_NAME[h.local.lang] ?? h.local.lang}`, h.sources.local]] : []),
        ] as Array<[string, SourceRef | null]>).map(([label, src]) => src && (
          <Pressable key={label} onPress={() => void Linking.openURL(src.url)} accessibilityRole="link" accessibilityLabel={`${label} จาก ${src.name}`}>
            <T size={12} muted>{label}: {src.name}{src.version ? ` (${src.version.replace(/T[\d:.]+Z$/, "")})` : ""}</T>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
