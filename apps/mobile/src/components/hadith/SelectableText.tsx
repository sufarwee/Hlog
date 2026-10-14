// เลือกคำแบบ Kindle ในข้อความ: แตะคำ → แตะคำอื่นเพื่อขยายช่วง
//  · mode "reader": แปล (แปลโดยเครื่อง) / ออกเสียง / คัดลอก / ไฮไลต์ / โน้ต
//  · mode "practice" (หน้าฝึกภาษา): คัดลอก + ออกเสียง เท่านั้น — ไม่เฉลยความหมายก่อนผู้เรียนลองแปล
// ไฮไลต์เก็บในเครื่อง (user.db → highlights)
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Linking, Text, TextInput, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { lookupForm, sliceWords, tokenize, translateUrl, type HighlightRow } from "@hlog/core";
import { Button, Card, T } from "@/components/ui";
import { useUserData } from "@/data/UserDataProvider";
import { useTheme } from "@/theme/ThemeProvider";
import { useApp } from "@/state/app";
import { AR_FONT } from "@/theme/fonts";
import { translate, type Tr } from "@/lib/translate";
import { LANG_NAME } from "@/lib/share";
import { noVoiceMessage, speak } from "@/lib/speak";

type Sel = { a: number; b: number; hl?: HighlightRow };

export function SelectableText({ text, lang, hadithId, size = 18, mode = "reader", arabic }: { text: string; lang: string; hadithId: number; size?: number; mode?: "reader" | "practice"; arabic?: boolean }) {
  const { theme } = useTheme();
  const { setup } = useApp();
  const ud = useUserData();
  const tokens = useMemo(() => tokenize(text), [text]);
  const [hls, setHls] = useState<HighlightRow[]>([]);
  const [sel, setSel] = useState<Sel | null>(null);
  const [noting, setNoting] = useState(false);
  const [note, setNote] = useState("");
  const [copied, setCopied] = useState(false);
  const [tr, setTr] = useState<Tr | "loading" | "offline" | null>(null);
  const [voiceMsg, setVoiceMsg] = useState<string | null>(null);
  const target = setup.localLang !== lang ? setup.localLang : lang === "en" ? "th" : "en";

  const load = useCallback(async () => setHls(await ud.listHighlights(hadithId, lang)), [ud, hadithId, lang]);
  useEffect(() => { void load(); setSel(null); setNoting(false); }, [load, text]);

  useEffect(() => { setTr(null); setVoiceMsg(null); }, [sel?.a, sel?.b]);
  const hlAt = (wi: number) => hls.find((h) => wi >= h.from && wi <= h.to);
  const tap = (wi: number) => {
    setCopied(false);
    if (!sel) { const h = mode === "reader" ? hlAt(wi) : undefined; setSel(h ? { a: h.from, b: h.to, hl: h } : { a: wi, b: wi }); setNote(h?.note ?? ""); return; }
    if (sel.hl) { setSel({ a: wi, b: wi }); setNoting(false); setTr(null); return; }        // กำลังดูไฮไลต์เดิม → เริ่มเลือกใหม่
    if (wi < sel.a) setSel({ a: wi, b: sel.b });
    else if (wi > sel.b) setSel({ a: sel.a, b: wi });
    else setSel({ a: wi, b: wi });                                              // แตะในช่วงที่เลือก = เหลือคำเดียว
  };
  const quote = sel ? sliceWords(tokens, sel.a, sel.b) : "";
  const clear = () => { setSel(null); setNoting(false); setNote(""); setCopied(false); setTr(null); setVoiceMsg(null); };
  async function doTranslate() {
    setTr("loading");
    const out = await translate(lookupForm(quote) || quote, lang, target);
    setTr(out ?? "offline");
  }
  async function doSpeak() { setVoiceMsg(null); if ((await speak(quote, lang)) === "no-voice") setVoiceMsg(noVoiceMessage(LANG_NAME[lang] ?? lang)); }

  async function saveHighlight(withNote?: string) {
    if (!sel) return;
    await ud.addHighlight(hadithId, lang, sel.a, sel.b, quote, withNote); await load(); clear();
  }

  return (
    <View style={{ gap: 8 }}>
      <T size={size} style={arabic ? { fontFamily: AR_FONT, lineHeight: Math.round(size * 2.1), textAlign: "right", writingDirection: "rtl" } : { lineHeight: Math.round(size * 1.6) }} accessibilityLanguage={arabic ? "ar" : undefined}>
        {tokens.map((t, i) => {
          if (!t.word) return t.text;
          const inSel = sel && t.wi >= sel.a && t.wi <= sel.b, inHl = mode === "reader" && !!hlAt(t.wi);
          return (
            <Text key={i} onPress={() => tap(t.wi)} suppressHighlighting
              style={inSel ? { backgroundColor: theme.accent, color: theme.onAccent } : inHl ? { backgroundColor: theme.accent + "40", textDecorationLine: "underline", textDecorationColor: theme.accent } : undefined}>
              {t.text}
            </Text>
          );
        })}
      </T>
      {!sel && <T size={12} muted>{mode === "practice" ? "แตะคำเพื่อฟังเสียงหรือคัดลอก" : "แตะคำเพื่อแปล ฟังเสียง คัดลอก หรือจดโน้ต"}</T>}

      {sel && (
        <Card style={{ gap: 10, padding: 12 }}>
          <T size={15} weight="700" numberOfLines={3}>“{quote}”</T>
          {sel.hl?.note && !noting ? <T size={14} muted>โน้ต: {sel.hl.note}</T> : null}
          {noting ? (
            <View style={{ gap: 8 }}>
              <TextInput value={note} onChangeText={setNote} multiline autoFocus placeholder="โน้ตของฉัน" placeholderTextColor={theme.textMuted}
                style={{ color: theme.text, fontSize: 16, minHeight: 56, borderBottomWidth: 1, borderColor: theme.line }} />
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Button title="บันทึกโน้ต" variant="primary" disabled={!note.trim() && !sel.hl} onPress={async () => {
                  if (sel.hl) { await ud.setHighlightNote(sel.hl.id, note); await load(); clear(); } else await saveHighlight(note);
                }} />
                <Button title="ยกเลิก" variant="text" onPress={() => setNoting(false)} />
              </View>
            </View>
          ) : (
            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
              {mode === "reader" && <Button title="แปล" icon="language" variant="primary" busy={tr === "loading"} onPress={() => void doTranslate()} />}
              <Button title="ฟัง" icon="volume-high" variant={mode === "practice" ? "primary" : "secondary"} onPress={() => void doSpeak()} />
              <Button title={copied ? "คัดลอกแล้ว" : "คัดลอก"} icon={copied ? "checkmark" : "copy-outline"} onPress={async () => { await Clipboard.setStringAsync(quote); setCopied(true); }} />
              {mode === "reader" && (sel.hl ? (<>
                <Button title={sel.hl.note ? "แก้โน้ต" : "เพิ่มโน้ต"} onPress={() => setNoting(true)} />
                <Button title="ลบไฮไลต์" variant="text" onPress={async () => { await ud.removeHighlight(sel.hl!.id); await load(); clear(); }} />
              </>) : (<>
                <Button title="ไฮไลต์" onPress={() => void saveHighlight()} />
                <Button title="โน้ต" onPress={() => setNoting(true)} />
              </>))}
              <Button title="ปิด" variant="text" onPress={clear} />
            </View>
          )}
          {voiceMsg ? <T size={12} muted>{voiceMsg}</T> : null}
          {tr === "offline" && (<View style={{ gap: 6 }}>
            <T size={13} style={{ color: theme.warn }}>แปลไม่ได้ในตอนนี้ (ต้องต่ออินเทอร์เน็ต) </T>
            <Button title="เปิดเว็บแปลแทน" variant="text" onPress={() => void Linking.openURL(translateUrl(quote, target))} />
          </View>)}
          {tr && typeof tr === "object" && (
            <View style={{ gap: 6, borderTopWidth: 1, borderColor: theme.line, paddingTop: 10 }}>
              <T size={17} weight="600" selectable>{tr.text}</T>
              {tr.translit ? <T size={14} muted selectable>คำอ่าน: {tr.translit}</T> : null}
              <T size={12} muted>แปลโดยเครื่อง ({LANG_NAME[target] ?? target}){tr.quality === "low" ? " · คุณภาพต่ำ (โหมดทดสอบ) — อาจผิดบริบท" : ""} · ใช้เพื่อช่วยเรียนรู้เท่านั้น ไม่ใช่คำแปลที่ผ่านการตรวจ</T>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Button compact title="คัดลอกคำแปล" icon="copy-outline" onPress={async () => { await Clipboard.setStringAsync(tr.text); }} />
                <Button compact title="เก็บเป็นโน้ต" icon="bookmark-outline" onPress={() => void saveHighlight(`แปลโดยเครื่อง: ${tr.text}`)} />
              </View>
            </View>
          )}
        </Card>
      )}
    </View>
  );
}
