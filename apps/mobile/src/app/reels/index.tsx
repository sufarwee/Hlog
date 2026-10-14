// โหมด Reels (IG-style): เลื่อนแนวตั้งทีละวลีสั้นของหะดีษ เว้นวรรคกว้าง จบเป็นชุดรายวัน (ไม่ไหลไม่รู้จบ — PRODUCT.md หลักข้อ 2)
// เก็บสไลด์ไว้เป็น "Reels ของฉัน" + จดโน้ต + วาดทับ · ฟังเสียง · แชร์
import React, { useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Modal, Pressable, Share, TextInput, View, type LayoutChangeEvent } from "react-native";
import { useRouter } from "expo-router";
import { chunkPhrases, introCount, type HadithView, type ReelRow } from "@hlog/core";
import { Ar, Button, DecoIcon, FontSizeButton, IconButton, Screen, Surface, T } from "@/components/ui";
import { ReelCanvas, parseStrokes, serializeStrokes, type Stroke, type StrokeColor } from "@/components/ReelCanvas";
import { useRepo } from "@/data/HadithProvider";
import { useUserData } from "@/data/UserDataProvider";
import { useApp } from "@/state/app";
import { useTheme } from "@/theme/ThemeProvider";
import { LANG_NAME, noticeText, refLine } from "@/lib/share";
import { noVoiceMessage, speak, stopSpeaking } from "@/lib/speak";
import { givePoints } from "@/lib/points";

type Slide =
  | { key: string; kind: "ar"; h: HadithView; idx: number; of: number; text: string }
  | { key: string; kind: "phrase"; h: HadithView; idx: number; of: number; text: string; lines: string[]; lang: string; intro: boolean }
  | { key: string; kind: "end"; h: HadithView; idx: number; of: number; text: string; lang: string }
  | { key: string; kind: "done" };

const today = () => new Date().toISOString().slice(0, 10);

export default function Reels() {
  const router = useRouter();
  const { repo } = useRepo();
  const ud = useUserData();
  const { setup } = useApp();
  const { theme } = useTheme();
  const [slides, setSlides] = useState<Slide[]>([]);
  const [saved, setSaved] = useState<Record<string, ReelRow>>({});
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [cur, setCur] = useState(0);
  const [noteFor, setNoteFor] = useState<Slide | null>(null);
  const [noteText, setNoteText] = useState("");
  const [drawing, setDrawing] = useState<{ slide: Slide; strokes: Stroke[] } | null>(null);
  const [color, setColor] = useState<StrokeColor>("ornament");
  const [msg, setMsg] = useState<string | null>(null);
  const list = useRef<FlatList<Slide>>(null);
  const slidesRef = useRef<Slide[]>([]); slidesRef.current = slides;
  const udRef = useRef(ud); udRef.current = ud;
  const onViewable = useRef(({ viewableItems }: { viewableItems: Array<{ index: number | null }> }) => { const i = viewableItems[0]?.index; if (i != null) { stopSpeaking(); setMsg(null); setCur(i); if (slidesRef.current[i]?.kind === "done") void givePoints(udRef.current, "reels", today()); } }).current;

  useEffect(() => {
    (async () => {
      const ids = await repo.dailySet(today(), 8);
      const out: Slide[] = [];
      for (let i = 0; i < ids.length; i++) {
        const h = (await repo.getHadith(ids[i]!))!;
        const lang = h.local ? h.local.lang : "en", tr = h.local?.text ?? h.en?.text ?? "";
        const ph = chunkPhrases(tr, lang);
        out.push({ key: `${h.id}:ar`, kind: "ar", h, idx: i + 1, of: ids.length, text: h.matnAr ?? h.textAr });
        const nIntro = introCount(ph);
        ph.forEach((p, k) => out.push({ key: `${h.id}:${k}`, kind: "phrase", h, idx: i + 1, of: ids.length, text: p, lang, intro: k < nIntro, lines: k < nIntro ? ph.slice(0, k + 1) : ph.slice(Math.max(nIntro, k - 2), k + 1) }));
        out.push({ key: `${h.id}:end`, kind: "end", h, idx: i + 1, of: ids.length, text: tr, lang });
      }
      out.push({ key: "done", kind: "done" });
      setSlides(out);
      setSaved(Object.fromEntries((await ud.listReels()).map((r) => [r.id, r])));
    })();
    return () => { stopSpeaking(); };
  }, [repo, ud]);

  const idOf = (s: Slide) => (s.kind === "phrase" ? `r${s.h.id}:${slideNo(s)}` : null);
  const slideNo = (s: Extract<Slide, { kind: "phrase" }>) => Number(s.key.split(":")[1]) + 1;
  const reelOf = (s: Slide) => { const id = idOf(s); return id ? saved[id] : undefined; };

  async function toggleSave(s: Slide) {
    if (s.kind !== "phrase") return;
    const n = slideNo(s), id = `r${s.h.id}:${n}`;
    if (saved[id]) { await ud.removeReel(s.h.id, n); setSaved(({ [id]: _, ...rest }) => rest); return; }
    await ud.saveReel(s.h.id, n, s.lang, s.text);
    const r = await ud.getReel(s.h.id, n); if (r) setSaved((m) => ({ ...m, [id]: r }));
  }
  async function persist(s: Extract<Slide, { kind: "phrase" }>, patch: { note?: string | null; drawing?: string | null }) {
    const n = slideNo(s); await ud.saveReel(s.h.id, n, s.lang, s.text, patch);
    const r = await ud.getReel(s.h.id, n); if (r) setSaved((m) => ({ ...m, [r.id]: r }));
  }
  async function listen(s: Slide) {
    setMsg(null);
    const [text, lang] = s.kind === "ar" ? [s.text, "ar"] : s.kind === "phrase" || s.kind === "end" ? [s.text, s.lang] : ["", "en"];
    if (!text) return;
    if ((await speak(text, lang)) === "no-voice") setMsg(noVoiceMessage(LANG_NAME[lang] ?? lang));
  }
  const share = (s: Slide) => { if (s.kind === "phrase") void Share.share({ message: `${s.lines.join("\n")}\n\n${refLine(s.h)}\nหมายเหตุ: ${noticeText(s.h)}\n— Hlog` }); };

  const onLayout = (e: LayoutChangeEvent) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  const current = slides[cur];
  const head = current && current.kind !== "done" ? `บทที่ ${current.idx} จาก ${current.of}` : "";

  return (
    <Screen>
      <View style={{ paddingHorizontal: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 56 }}>
        <IconButton icon="close" label="ปิด Reels" onPress={() => router.back()} />
        <T size={14} muted accessibilityLiveRegion="polite">{head}</T>
        <View style={{ flexDirection: "row", gap: 8 }}><IconButton icon="albums-outline" label="Reels ของฉัน" onPress={() => router.push("/reels/saved")} /><FontSizeButton /></View>
      </View>

      <View style={{ flex: 1 }} onLayout={onLayout}>
        {box.h > 0 && (
          <FlatList ref={list} data={slides} keyExtractor={(s) => s.key} pagingEnabled scrollEnabled={!drawing} showsVerticalScrollIndicator={false}
            getItemLayout={(_, i) => ({ length: box.h, offset: box.h * i, index: i })} windowSize={3} initialNumToRender={2}
            onViewableItemsChanged={onViewable} viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
            renderItem={({ item: s, index }) => (
              <View style={{ width: box.w, height: box.h, paddingHorizontal: s.kind === "phrase" || s.kind === "end" ? 64 : 32, justifyContent: "center" }}>
                {s.kind === "ar" && (<View style={{ gap: 18 }}><Ar size={34} center style={{ lineHeight: 74 }}>{s.text}</Ar><T size={13} muted style={{ textAlign: "center" }}>{s.h.collectionName.th}{s.h.hadithNo ? ` · ${s.h.hadithNo}` : ""}</T></View>)}
                {s.kind === "phrase" && (
                  <View style={{ gap: 22 }}>
                    {s.lines.map((l, i) => {
                      const last = i === s.lines.length - 1;
                      if (s.intro) return <T key={i} size={last ? 20 : 17} muted style={{ textAlign: "center", opacity: last ? 1 : 0.6, lineHeight: 30 }}>{l}</T>;   // ส่วนนำของผู้รายงาน: เล็กและจาง
                      return <T key={i} size={last ? 30 : 22} weight={last ? "700" : "400"} style={{ textAlign: "center", opacity: last ? 1 : i === s.lines.length - 2 ? 0.45 : 0.25, lineHeight: last ? 46 : 34 }}>{l}</T>;
                    })}
                    {reelOf(s)?.note ? <T size={15} muted style={{ textAlign: "center" }}>โน้ต: {reelOf(s)!.note}</T> : null}
                  </View>
                )}
                {s.kind === "end" && (
                  <View style={{ gap: 14, alignItems: "center" }}>
                    <T size={18} weight="700" style={{ textAlign: "center" }}>{refLine(s.h)}</T>
                    <T size={13} muted style={{ textAlign: "center" }}>ตัวบท/เลข/เกรด: {s.h.sources.ar.name}{s.h.sources.local || s.h.sources.en ? ` · คำแปล: ${(s.h.sources.local ?? s.h.sources.en)!.name}` : ""}</T>
                    <View style={{ backgroundColor: theme.notice, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14 }}><T size={13} weight="700" style={{ color: theme.onNotice }}>{noticeText(s.h)}</T></View>
                    <Button compact title="อ่านบทเต็ม" icon="open-outline" onPress={() => router.push(`/hadith/${s.h.id}`)} />
                  </View>
                )}
                {s.kind === "done" && (
                  <View style={{ gap: 14, alignItems: "center" }}>
                    <DecoIcon name="checkmark-circle" size={56} color={theme.ok} />
                    <T size={24} weight="800" style={{ textAlign: "center" }}>จบชุดวันนี้</T>
                    <T muted style={{ textAlign: "center" }}>พรุ่งนี้จะมีชุดใหม่ · ทบทวนที่เก็บไว้ได้ใน "Reels ของฉัน"</T>
                    <Button title="Reels ของฉัน" icon="albums-outline" variant="primary" onPress={() => router.replace("/reels/saved")} />
                    <Button title="กลับ" variant="text" onPress={() => router.back()} />
                  </View>
                )}
                {s.kind === "phrase" && reelOf(s)?.drawing ? <ReelCanvas width={box.w} height={box.h} strokes={parseStrokes(reelOf(s)!.drawing)} /> : null}
                {index === 0 && <T size={12} muted style={{ position: "absolute", bottom: 20, alignSelf: "center" }}>เลื่อนขึ้นเพื่อไปต่อ</T>}
              </View>
            )}
          />
        )}

        {/* แถบปุ่มด้านขวา (แบบ Reels) */}
        {current && current.kind !== "done" && !drawing && (
          <View style={{ position: "absolute", right: 10, bottom: 56, gap: 10 }}>
            {current.kind === "phrase" && <IconButton icon={reelOf(current) ? "bookmark" : "bookmark-outline"} label={reelOf(current) ? "เอาออกจาก Reels ของฉัน" : "เก็บไว้ใน Reels ของฉัน"} onPress={() => void toggleSave(current)} />}
            {current.kind === "phrase" && <IconButton icon="create-outline" label="จดโน้ต" onPress={() => { setNoteFor(current); setNoteText(reelOf(current)?.note ?? ""); }} />}
            {current.kind === "phrase" && <IconButton icon="brush-outline" label="วาด" onPress={() => setDrawing({ slide: current, strokes: parseStrokes(reelOf(current)?.drawing) })} />}
            <IconButton icon="volume-high" label="ฟังเสียง" onPress={() => void listen(current)} />
            {current.kind === "phrase" && <IconButton icon="share-outline" label="แชร์" onPress={() => share(current)} />}
          </View>
        )}
        {msg ? <View style={{ position: "absolute", left: 16, right: 80, bottom: 16 }}><T size={12} muted>{msg}</T></View> : null}

        {/* โหมดวาด: ผืนวาดเต็มสไลด์ + แถบเครื่องมือ */}
        {drawing && drawing.slide.kind === "phrase" && (<>
          <ReelCanvas width={box.w} height={box.h} strokes={drawing.strokes} editing color={color} onChange={(s) => setDrawing({ ...drawing, strokes: s })} />
          <View style={{ position: "absolute", left: 12, right: 12, bottom: 12 }}>
            <Surface blur radius={28} style={{ padding: 10, flexDirection: "row", alignItems: "center", gap: 8, justifyContent: "space-between" }}>
              <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
                {(["text", "ornament", "accent"] as StrokeColor[]).map((c) => (
                  <Pressable key={c} onPress={() => setColor(c)} accessibilityRole="radio" accessibilityLabel={`สี${c === "text" ? "ตัวอักษร" : c === "ornament" ? "ทอง" : "เขียว"}`} accessibilityState={{ selected: color === c }}
                    style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
                    <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: c === "text" ? theme.text : c === "ornament" ? theme.ornament ?? theme.accent : theme.accent, borderWidth: color === c ? 3 : 1, borderColor: color === c ? theme.accent : theme.line }} />
                  </Pressable>
                ))}
              </View>
              <View style={{ flexDirection: "row", gap: 4 }}>
                <IconButton icon="arrow-undo" label="ย้อนเส้นล่าสุด" onPress={() => setDrawing({ ...drawing, strokes: drawing.strokes.slice(0, -1) })} />
                <IconButton icon="trash-outline" label="ล้างทั้งหมด" onPress={() => setDrawing({ ...drawing, strokes: [] })} />
                <Button title="เสร็จ" variant="primary" onPress={async () => {
                  const s = drawing.slide as Extract<Slide, { kind: "phrase" }>;
                  await persist(s, { drawing: drawing.strokes.length ? serializeStrokes(drawing.strokes) : null }); setDrawing(null);
                }} />
              </View>
            </Surface>
          </View>
        </>)}
      </View>

      {/* จดโน้ต */}
      <Modal visible={!!noteFor} transparent animationType="slide" onRequestClose={() => setNoteFor(null)} statusBarTranslucent>
        <Pressable accessibilityLabel="ปิด" style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.35)", justifyContent: "flex-end" }} onPress={() => setNoteFor(null)}>
          <Pressable accessible={false} onPress={() => {}}>
            <Surface blur radius={28} style={{ margin: 12, padding: 20, gap: 12, alignSelf: "center", width: "100%", maxWidth: 560 }}>
              <T size={17} weight="700" accessibilityRole="header">โน้ตของฉัน</T>
              <T size={14} muted numberOfLines={2}>{noteFor && noteFor.kind === "phrase" ? noteFor.text : ""}</T>
              <TextInput value={noteText} onChangeText={setNoteText} multiline autoFocus placeholder="จดสิ่งที่อยากจำ" placeholderTextColor={theme.textMuted} accessibilityLabel="โน้ตของฉัน"
                style={{ color: theme.text, fontSize: 16, minHeight: 72, textAlignVertical: "top", borderWidth: 1, borderColor: theme.line, borderRadius: 14, padding: 12 }} />
              <View style={{ flexDirection: "row", gap: 10 }}>
                <View style={{ flex: 1 }}><Button title="ยกเลิก" onPress={() => setNoteFor(null)} /></View>
                <View style={{ flex: 1 }}><Button title="บันทึก" variant="primary" onPress={async () => { if (noteFor && noteFor.kind === "phrase") await persist(noteFor, { note: noteText }); setNoteFor(null); }} /></View>
              </View>
            </Surface>
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}
