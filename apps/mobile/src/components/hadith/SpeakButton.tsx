// ปุ่มเล่น/หยุดเสียงอ่าน — แตะอีกครั้งเพื่อหยุด · ถ้าเครื่องไม่มีเสียงภาษานั้นบอกวิธีเพิ่ม
import React, { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { DecoIcon, T } from "@/components/ui";
import { noVoiceMessage, speak, stopSpeaking } from "@/lib/speak";
import { useTheme } from "@/theme/ThemeProvider";

export function SpeakButton({ text, lang, langName, label }: { text: string; lang: string; langName: string; label: string }) {
  const { theme } = useTheme();
  const [playing, setPlaying] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => () => { stopSpeaking(); }, []);
  async function toggle() {
    setMsg(null);
    if (playing) { stopSpeaking(); setPlaying(false); return; }
    setPlaying(true);
    const r = await speak(text, lang, () => setPlaying(false));
    if (r === "no-voice") { setPlaying(false); setMsg(noVoiceMessage(langName)); }
  }
  return (
    <View style={{ alignItems: "flex-end", gap: 4, flexShrink: 1 }}>
      <Pressable onPress={() => void toggle()} accessibilityRole="button" accessibilityLabel={playing ? `หยุดอ่าน ${label}` : `ฟัง ${label}`} hitSlop={8}
        style={{ minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" }}>
        <DecoIcon name={playing ? "stop-circle" : "volume-high"} size={playing ? 28 : 24} color={playing ? theme.accent : theme.textMuted} />
      </Pressable>
      {msg ? <T size={12} muted style={{ maxWidth: 260 }}>{msg}</T> : null}
    </View>
  );
}
