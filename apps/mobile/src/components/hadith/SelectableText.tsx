// เลือกคำแบบ Kindle ในคำแปลอังกฤษ: แตะคำ → แตะคำอื่นเพื่อขยายช่วง → แปล / คัดลอก / ไฮไลต์ / โน้ต
// ไฮไลต์เก็บในเครื่อง (user.db → highlights) · "แปล" เปิดเว็บแปลภายนอก (ผู้ใช้กดเอง ไม่เก็บคำแปลของเครื่องแปลไว้ในแอป)
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Linking, Text, TextInput, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { sliceWords, tokenize, translateUrl, type HighlightRow } from "@hlog/core";
import { Button, Card, T } from "@/components/ui";
import { useUserData } from "@/data/UserDataProvider";
import { useTheme } from "@/theme/ThemeProvider";

type Sel = { a: number; b: number; hl?: HighlightRow };

export function SelectableText({ text, lang, hadithId, size = 18 }: { text: string; lang: string; hadithId: number; size?: number }) {
  const { theme } = useTheme();
  const ud = useUserData();
  const tokens = useMemo(() => tokenize(text), [text]);
  const [hls, setHls] = useState<HighlightRow[]>([]);
  const [sel, setSel] = useState<Sel | null>(null);
  const [noting, setNoting] = useState(false);
  const [note, setNote] = useState("");
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => setHls(await ud.listHighlights(hadithId, lang)), [ud, hadithId, lang]);
  useEffect(() => { void load(); setSel(null); setNoting(false); }, [load, text]);

  const hlAt = (wi: number) => hls.find((h) => wi >= h.from && wi <= h.to);
  const tap = (wi: number) => {
    setCopied(false);
    if (!sel) { const h = hlAt(wi); setSel(h ? { a: h.from, b: h.to, hl: h } : { a: wi, b: wi }); setNote(h?.note ?? ""); return; }
    if (sel.hl) { setSel({ a: wi, b: wi }); setNoting(false); return; }        // กำลังดูไฮไลต์เดิม → เริ่มเลือกใหม่
    if (wi < sel.a) setSel({ a: wi, b: sel.b });
    else if (wi > sel.b) setSel({ a: sel.a, b: wi });
    else setSel({ a: wi, b: wi });                                              // แตะในช่วงที่เลือก = เหลือคำเดียว
  };
  const quote = sel ? sliceWords(tokens, sel.a, sel.b) : "";
  const clear = () => { setSel(null); setNoting(false); setNote(""); setCopied(false); };

  async function saveHighlight(withNote?: string) {
    if (!sel) return;
    await ud.addHighlight(hadithId, lang, sel.a, sel.b, quote, withNote); await load(); clear();
  }

  return (
    <View style={{ gap: 8 }}>
      <T size={size} style={{ lineHeight: Math.round(size * 1.6) }}>
        {tokens.map((t, i) => {
          if (!t.word) return t.text;
          const inSel = sel && t.wi >= sel.a && t.wi <= sel.b, inHl = !!hlAt(t.wi);
          return (
            <Text key={i} onPress={() => tap(t.wi)} suppressHighlighting
              style={inSel ? { backgroundColor: theme.accent, color: theme.onAccent } : inHl ? { backgroundColor: theme.accent + "40", textDecorationLine: "underline", textDecorationColor: theme.accent } : undefined}>
              {t.text}
            </Text>
          );
        })}
      </T>
      {!sel && <T size={12} muted>แตะคำเพื่อแปล คัดลอก หรือจดโน้ต</T>}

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
              <Button title="แปล" variant="primary" onPress={() => void Linking.openURL(translateUrl(quote))} />
              <Button title={copied ? "คัดลอกแล้ว ✓" : "คัดลอก"} onPress={async () => { await Clipboard.setStringAsync(quote); setCopied(true); }} />
              {sel.hl ? (<>
                <Button title={sel.hl.note ? "แก้โน้ต" : "เพิ่มโน้ต"} onPress={() => setNoting(true)} />
                <Button title="ลบไฮไลต์" variant="text" onPress={async () => { await ud.removeHighlight(sel.hl!.id); await load(); clear(); }} />
              </>) : (<>
                <Button title="ไฮไลต์" onPress={() => void saveHighlight()} />
                <Button title="โน้ต" onPress={() => setNoting(true)} />
              </>)}
              <Button title="ปิด" variant="text" onPress={clear} />
            </View>
          )}
          {!noting && <T size={12} muted>“แปล” เปิดเว็บแปลภาษาภายนอกแอป (เครื่องแปล ไม่ใช่คำแปลที่ผ่านการตรวจ)</T>}
        </Card>
      )}
    </View>
  );
}
