// ฝึกภาษาด้วยหะดีษ (เดิม "บัตรทบทวน") — ui-v2-brief รอบ 2 / shape-v2 รอบ ข
// ลำดับ: บริบท → ใบ้คำศัพท์ (ความหมายแปลโดยเครื่อง ติดป้าย) → ลองแปล/จดโน้ต → เฉลย (คำแปลที่ตรวจแล้วจากแหล่งที่อนุมัติ) → ให้คะแนนตัวเอง (SRS)
// คู่ภาษา: ด้านหน้า = อังกฤษ | อาหรับ | ＋ภาษาอื่น · เฉลย = ภาษาของผู้ใช้ · แตะคำในหน้านี้ = คัดลอก+ฟังเท่านั้น (ไม่เฉลยก่อน)
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, TextInput, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import { epochDay, hintKeywords, type HadithView, type SrsAnswer } from "@hlog/core";
import { Ar, Button, Chip, DecoIcon, HeaderBar, NoticeBanner, Pill, Screen, Surface, T } from "@/components/ui";
import { GradeBadge } from "@/components/hadith/GradeBadge";
import { SelectableText } from "@/components/hadith/SelectableText";
import { useRepo } from "@/data/HadithProvider";
import { useUserData } from "@/data/UserDataProvider";
import { useTheme } from "@/theme/ThemeProvider";
import { useApp } from "@/state/app";
import { kvGet, kvSet } from "@/lib/kv";
import { givePoints } from "@/lib/points";
import { translate, type Tr } from "@/lib/translate";
import { LANG_NAME } from "@/lib/share";
import { noVoiceMessage, speak, stopSpeaking } from "@/lib/speak";

type Front = string;   // "en" | "ar" | รหัสภาษาอื่น
const EXTRA = ["th", "zh", "ja", "vi", "km", "my", "ms", "id"];

export default function Practice() {
  const router = useRouter();
  const { theme } = useTheme();
  const { repo } = useRepo();
  const { setup } = useApp();
  const ud = useUserData();
  const today = epochDay();
  const local = setup.localLang;
  const [queue, setQueue] = useState<number[]>([]);
  const [total, setTotal] = useState(0);
  const [done, setDone] = useState(0);
  const [h, setH] = useState<HadithView | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [front, setFront] = useState<Front>("en");
  const [menu, setMenu] = useState(false);
  const [ctx, setCtx] = useState(false);          // ใบ้ 1: บริบท
  const [vocab, setVocab] = useState<Record<string, Tr | "loading" | "offline">>({});
  const [vocabOpen, setVocabOpen] = useState(false);   // ใบ้ 2: คำศัพท์
  const [attempt, setAttempt] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [slow, setSlow] = useState(false);
  const [voiceMsg, setVoiceMsg] = useState<string | null>(null);
  const [translit, setTranslit] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const scroller = React.useRef<ScrollView>(null);

  useEffect(() => { void kvGet<Front>("practiceFront", "en").then(setFront); return () => { stopSpeaking(); }; }, []);
  const chooseFront = (f: Front) => { setFront(f); void kvSet("practiceFront", f); resetCard(); };
  function resetCard() { setCtx(false); setVocab({}); setVocabOpen(false); setAttempt(""); setRevealed(false); setTranslit(null); setSaved(false); setVoiceMsg(null); stopSpeaking(); }

  const load = useCallback(async () => {
    const due = await ud.dueToday(today, 20);
    setQueue(due.map((c) => c.hadithId)); setTotal((await ud.listCards()).length); setDone(0); resetCard(); setLoaded(true);
  }, [ud, today]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { setH(null); resetCard(); if (queue[0] != null) void repo.getHadith(queue[0]).then(setH); }, [queue, repo]);

  // ข้อความด้านหน้า / เฉลย ของบทนี้ตามคู่ภาษา
  const pair = useMemo(() => {
    if (!h) return null;
    const arText = h.matnAr ?? h.textAr;
    const frontText = front === "ar" ? arText : front === "en" ? h.en?.text : h.local?.lang === front ? h.local.text : undefined;
    // เฉลย = คำแปลที่ตรวจแล้ว: ภาษาของผู้ใช้ (ถ้าไม่ใช่ภาษาด้านหน้า) · ถ้าด้านหน้าเป็นอาหรับและไม่มีภาษาผู้ใช้ ใช้อังกฤษ
    const answer = front !== local && h.local?.lang === local ? { text: h.local.text, lang: local, source: h.sources.local?.name ?? h.local.sourceName }
      : front === "ar" && h.en ? { text: h.en.text, lang: "en", source: h.sources.en?.name ?? "" }
      : front !== "en" && h.en ? { text: h.en.text, lang: "en", source: h.sources.en?.name ?? "" } : null;
    return { frontText, answer, arText };
  }, [h, front, local]);

  const keywords = useMemo(() => (h?.en ? hintKeywords(h.en.text, 4) : []), [h]);
  const target = front === "ar" || front === "en" ? local : "en";   // ภาษาที่ใช้แปลคำใบ้ให้ผู้เรียน

  async function showVocab() {
    setVocabOpen(true);
    for (const w of keywords) {
      if (vocab[w]) continue;
      setVocab((v) => ({ ...v, [w]: "loading" }));
      const out = await translate(w, "en", target === "en" ? "th" : target);
      setVocab((v) => ({ ...v, [w]: out ?? "offline" }));
    }
  }
  async function listen(text: string, lang: string) {
    setVoiceMsg(null);
    const r = await speak(text, lang, undefined, slow ? 0.55 : undefined);
    if (r === "no-voice") setVoiceMsg(noVoiceMessage(LANG_NAME[lang] ?? lang));
  }
  async function showTranslit() {
    if (!pair?.arText) return;
    setTranslit("…");
    const out = await translate(pair.arText.slice(0, 380), "ar", "en");
    setTranslit(out?.translit ?? (out ? "ยังไม่มีคำอ่านสำหรับข้อความนี้ (ต้องตั้งค่าบริการแปลของเซิร์ฟเวอร์)" : "ต้องต่ออินเทอร์เน็ต"));
  }
  async function saveAttempt() {
    if (!h || !attempt.trim()) return;
    await ud.addHighlight(h.id, "attempt", 0, 0, `คำแปลของฉัน (${LANG_NAME[front] ?? front})`, attempt);
    setSaved(true);
  }
  async function rate(a: SrsAnswer) {
    const id = queue[0]; if (id == null) return;
    await ud.reviewCard(id, a, today);
    void givePoints(ud, "practice", String(id));
    setQueue((q) => q.slice(1)); setDone((d) => d + 1);
    if (queue.length === 1) await ud.recordResult("flashcard", "daily", done + 1, 3);
  }
  const skip = () => setQueue((q) => [...q.slice(1), q[0]!]);
  async function addStarter() { for (const id of await repo.random(5)) await ud.addCard(id, today); await load(); }

  const frontLabel = front === "en" ? "English" : front === "ar" ? "العربية" : (LANG_NAME[front] ?? front);
  const usable = !!pair?.frontText && !!pair.answer;

  return (
    <Screen>
      <ScrollView ref={scroller} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 56, gap: 14 }}>
        <HeaderBar title="ฝึกภาษาด้วยหะดีษ" />

        {!loaded ? <T muted>กำลังโหลด…</T> : total === 0 ? (
          <Surface style={{ padding: 20, gap: 12 }}>
            <T weight="700" size={19}>ยังไม่มีบทสำหรับฝึก</T>
            <T muted>กด "ทำเป็นบัตร" ในหน้าอ่านหะดีษ ระบบจะนัดให้กลับมาฝึกตอนที่ใกล้จะลืม</T>
            <Button title="เริ่มด้วยหะดีษ 5 บท" icon="add" variant="primary" onPress={() => void addStarter()} />
          </Surface>
        ) : queue.length === 0 ? (
          <Surface style={{ padding: 24, gap: 10, alignItems: "center" }}>
            <DecoIcon name="checkmark-circle" size={48} color={theme.ok} />
            <T weight="800" size={20}>วันนี้ฝึกครบแล้ว</T>
            <T muted style={{ textAlign: "center" }}>มีทั้งหมด {total} บท · ระบบจะนัดให้กลับมาฝึกอีกเมื่อถึงเวลา</T>
            <Button title="เพิ่ม 5 บท" icon="add" variant="secondary" onPress={() => void addStarter()} />
          </Surface>
        ) : h && pair && (
          <View style={{ gap: 14 }}>
            {/* คู่ภาษา: อังกฤษ | อาหรับ | ＋ */}
            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <T size={13} muted weight="700">ฝึกจาก</T>
              <Chip label="English" selected={front === "en"} onPress={() => chooseFront("en")} />
              <Chip label="العربية" selected={front === "ar"} onPress={() => chooseFront("ar")} />
              <Chip label={EXTRA.includes(front) ? (LANG_NAME[front] ?? front) : "＋ ภาษาอื่น"} selected={EXTRA.includes(front)} onPress={() => setMenu(true)} />
            </View>
            <T size={13} muted>เฉลยเป็นคำแปลที่ตรวจแล้ว · เหลือ {queue.length} บท · ทำแล้ว {done}</T>

            {!usable ? (
              <Surface style={{ padding: 18, gap: 10 }}>
                <T weight="700">บทนี้ยังไม่มี{!pair.frontText ? `ข้อความภาษา${frontLabel}` : "คำแปลที่ตรวจแล้วสำหรับเฉลย"}</T>
                <T size={14} muted>ติดตั้งชุดข้อมูลเสริมที่แท็บ ฉัน หรือสลับคู่ภาษา</T>
                <Button title="ข้ามไปบทถัดไป" onPress={() => { resetCard(); skip(); }} />
              </Surface>
            ) : (<>
              {/* ด้านหน้า: ข้อความที่ต้องแปล */}
              <Surface style={{ padding: 20, gap: 12 }}>
                {front === "ar"
                  ? <SelectableText key={`${h.id}-ar`} text={pair.frontText!} lang="ar" hadithId={h.id} size={26} mode="practice" arabic />
                  : <SelectableText key={`${h.id}-${front}`} text={pair.frontText!} lang={front} hadithId={h.id} size={19} mode="practice" />}
                <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                  <Button compact title="ฟังประโยค" icon="volume-high" variant="primary" onPress={() => void listen(pair.frontText!, front)} />
                  <Button compact title={slow ? "ช้า: เปิด" : "ช้า"} icon="speedometer-outline" variant={slow ? "primary" : "secondary"} onPress={() => setSlow(!slow)} />
                  {front === "ar" && <Button compact title="คำอ่าน" icon="text-outline" onPress={() => void showTranslit()} />}
                </View>
                {voiceMsg ? <T size={12} muted>{voiceMsg}</T> : null}
                {translit ? <View style={{ gap: 2 }}><T size={15} selectable>{translit}</T><T size={12} muted>คำอ่านตัวอักษรละติน · สร้างโดยเครื่อง</T></View> : null}
              </Surface>

              {/* ใบ้ */}
              <View style={{ gap: 10 }}>
                <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                  <Button compact title="ใบ้: บริบท" icon="bulb-outline" variant={ctx ? "primary" : "secondary"} onPress={() => setCtx(true)} />
                  {keywords.length > 0 && <Button compact title="ใบ้: คำศัพท์" icon="key-outline" variant={vocabOpen ? "primary" : "secondary"} onPress={() => void showVocab()} />}
                </View>
                {ctx && (
                  <Surface style={{ padding: 14, gap: 6 }}>
                    <T size={15}>{[h.topics.length ? `หมวด: ${h.topics.slice(0, 2).map((t) => t.name).join(" · ")}` : null, h.collectionName.th].filter(Boolean).join("  ·  ")}</T>
                    {h.en?.attribution ? <T size={14} muted>ผู้รายงาน: {h.en.attribution}</T> : null}
                  </Surface>
                )}
                {vocabOpen && (
                  <Surface style={{ padding: 14, gap: 10 }}>
                    <T size={14} weight="700">คำสำคัญของบทนี้</T>
                    {keywords.map((w) => {
                      const v = vocab[w];
                      return (
                        <View key={w} style={{ gap: 2 }}>
                          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                            <T weight="600" style={{ flex: 1 }}>{w}</T>
                            <Pressable onPress={() => void listen(w, "en")} accessibilityRole="button" accessibilityLabel={`ฟังคำว่า ${w}`} hitSlop={8} style={{ minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" }}><DecoIcon name="volume-high" size={20} color={theme.textMuted} /></Pressable>
                            <Pressable onPress={() => void Clipboard.setStringAsync(w)} accessibilityRole="button" accessibilityLabel={`คัดลอกคำว่า ${w}`} hitSlop={8} style={{ minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" }}><DecoIcon name="copy-outline" size={20} color={theme.textMuted} /></Pressable>
                          </View>
                          <T size={15} muted>{v === "loading" || !v ? "กำลังหาความหมาย…" : v === "offline" ? "ต้องต่ออินเทอร์เน็ตเพื่อดูความหมาย" : `${v.text}${v.quality === "low" ? "  (คุณภาพต่ำ)" : ""}`}</T>
                        </View>
                      );
                    })}
                    <T size={12} muted>ความหมายแปลโดยเครื่อง ใช้เป็นคำใบ้เท่านั้น — เฉลยจริงคือคำแปลที่ตรวจแล้ว</T>
                  </Surface>
                )}
              </View>

              {/* ลองแปล / โน้ต */}
              <Surface style={{ padding: 16, gap: 10 }}>
                <T size={15} weight="700" accessibilityRole="header">ลองแปลดู หรือจดโน้ตไว้</T>
                <TextInput value={attempt} onChangeText={setAttempt} multiline placeholder={`พิมพ์คำแปลของคุณ (${LANG_NAME[local] ?? local})`} placeholderTextColor={theme.textMuted}
                  accessibilityLabel="คำแปลของฉัน" style={{ color: theme.text, fontSize: 16, minHeight: 72, textAlignVertical: "top", borderWidth: 1, borderColor: theme.line, borderRadius: 14, padding: 12 }} />
              </Surface>

              {!revealed ? (
                <Button title="ดูเฉลย" variant="primary" onPress={() => { setRevealed(true); setTimeout(() => scroller.current?.scrollToEnd({ animated: true }), 120); }} />
              ) : (<>
                <NoticeBanner level={h.local?.disclaimerLevel ?? "soft"} compact />
                {attempt.trim() ? (
                  <Surface style={{ padding: 16, gap: 6 }}>
                    <T size={13} muted weight="700">ของคุณ</T>
                    <T>{attempt}</T>
                    <Button compact title={saved ? "บันทึกเป็นโน้ตแล้ว" : "บันทึกเป็นโน้ต"} icon={saved ? "checkmark" : "bookmark-outline"} disabled={saved} onPress={() => void saveAttempt()} />
                  </Surface>
                ) : null}
                <Surface style={{ padding: 16, gap: 8 }}>
                  <T size={13} muted weight="700">เฉลย · {LANG_NAME[pair.answer!.lang] ?? pair.answer!.lang}</T>
                  {pair.answer!.lang === "ar" ? <Ar size={22}>{pair.answer!.text}</Ar> : <T size={18} weight="500" selectable style={{ lineHeight: 29 }}>{pair.answer!.text}</T>}
                  <T size={12} muted>ที่มา: {pair.answer!.source}</T>
                  <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                    <Button compact title="ฟังเฉลย" icon="volume-high" onPress={() => void listen(pair.answer!.text, pair.answer!.lang)} />
                    <Button compact title="เปิดบทเต็ม" icon="open-outline" onPress={() => router.push(`/hadith/${h.id}`)} />
                  </View>
                </Surface>
                <View style={{ flexDirection: "row", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <Pill icon="book-outline">{h.hadithNo ? `${h.collectionName.th} ${h.hadithNo}` : h.refLabel}</Pill>
                  <GradeBadge grade={h.grade} size="sm" />
                </View>
                <T muted size={14}>จำได้แค่ไหน?</T>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <View style={{ flex: 1 }}><Button title="ยาก" onPress={() => void rate("hard")} /></View>
                  <View style={{ flex: 1 }}><Button title="พอได้" onPress={() => void rate("good")} /></View>
                  <View style={{ flex: 1 }}><Button title="ง่าย" variant="primary" onPress={() => void rate("easy")} /></View>
                </View>
              </>)}
              <T size={12} muted>ฝึกพูดตาม: กด "ฟังประโยค" แล้วพูดตามได้เลย (การตรวจเสียงพูดจะมาในรุ่นถัดไป — ต้องใช้แอปที่ build เอง)</T>
            </>)}
          </View>
        )}
      </ScrollView>

      {/* เมนู ＋ ภาษาอื่น */}
      <Modal visible={menu} transparent animationType="slide" onRequestClose={() => setMenu(false)} statusBarTranslucent>
        <Pressable accessibilityLabel="ปิด" style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.35)", justifyContent: "flex-end" }} onPress={() => setMenu(false)}>
          <Pressable accessible={false} onPress={() => {}}>
            <Surface blur radius={28} style={{ margin: 12, padding: 20, gap: 10, alignSelf: "center", width: "100%", maxWidth: 560 }}>
              <T size={17} weight="700" accessibilityRole="header">ฝึกจากภาษาอื่น</T>
              <T size={13} muted>ใช้ได้เฉพาะภาษาที่มีคำแปลที่ตรวจแล้วอยู่ในเครื่อง</T>
              {EXTRA.map((l) => {
                const ok = l === local && l !== "en";   // ตอนนี้ในเครื่องมีเฉพาะภาษาของผู้ใช้ (ชุดภาษาอื่นดาวน์โหลดได้ในรุ่นถัดไป)
                return (
                  <Pressable key={l} disabled={!ok} onPress={() => { chooseFront(l); setMenu(false); }} accessibilityRole="button" accessibilityState={{ disabled: !ok }}
                    style={{ minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "space-between", opacity: ok ? 1 : 0.5 }}>
                    <T weight="600">{LANG_NAME[l] ?? l}</T>
                    <T size={13} muted>{ok ? "พร้อมใช้" : "ต้องติดตั้งชุดภาษา (เร็วๆ นี้)"}</T>
                  </Pressable>
                );
              })}
              <Button title="ปิด" variant="text" onPress={() => setMenu(false)} />
            </Surface>
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}
