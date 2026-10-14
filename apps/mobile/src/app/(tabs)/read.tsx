// แท็บ "อ่าน": หะดีษประจำวัน + (สุ่ม หรือ ถามอารมณ์ ตามที่ตั้งไว้) — design/recommendation.md · v2 ui-v2-brief.md
import React, { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import type { MoodPick } from "@hlog/core";
import { useRouter } from "expo-router";
import { Button, DecoIcon, PageTitle, Screen, Surface, T, TAB_SPACE } from "@/components/ui";
import { kvGet, kvSet } from "@/lib/kv";
import { HadithCard } from "@/components/hadith/HadithCard";
import { useRepo } from "@/data/HadithProvider";
import { useApp } from "@/state/app";
import { useTheme } from "@/theme/ThemeProvider";

const today = () => new Date().toISOString().slice(0, 10);
const thaiDate = () => new Date().toLocaleDateString("th-TH", { weekday: "long", day: "numeric", month: "long" });

export default function Read() {
  const { repo } = useRepo();
  const router = useRouter();
  const { setup } = useApp();
  const { theme } = useTheme();
  const [motto, setMotto] = useState<number | null>(null);
  const [picks, setPicks] = useState<MoodPick[]>([]);
  const [moods, setMoods] = useState<Array<{ slug: string; emoji: string; nameTh: string; comfortTh: string | null }>>([]);
  const [mood, setMood] = useState<string | null>(null);

  useEffect(() => {
    void repo.motto(today()).then(setMotto);
    void repo.moods().then(setMoods);
    if (setup.openMode === "random") void repo.random(2).then((ids) => setPicks(ids.map((id) => ({ id, intent: "random", labelTh: "สุ่มให้วันนี้" }))));
  }, [repo, setup.openMode]);

  // จำบทที่เพิ่งเห็นต่ออารมณ์ (60 บทล่าสุด) เพื่อไม่ส่งซ้ำ — เก็บในเครื่อง ไม่ขึ้น server
  const smart = useCallback(async (slug: string, extraExclude: number[] = []) => {
    const seen = await kvGet<number[]>(`seen:${slug}`, []);
    const next = await repo.pickForMood(slug, { n: 2, exclude: [...seen, ...extraExclude] });
    await kvSet(`seen:${slug}`, [...next.map((x) => x.id), ...seen].slice(0, 60));
    setPicks(next);
  }, [repo]);
  const pickMood = useCallback(async (slug: string) => { setMood(slug); await smart(slug); }, [smart]);
  const more = useCallback(async () => {
    if (mood) await smart(mood, picks.map((p) => p.id));
    else setPicks((await repo.random(2, picks.map((p) => p.id))).map((id) => ({ id, intent: "random", labelTh: "สุ่มให้วันนี้" })));
  }, [repo, mood, picks, smart]);
  const cur = moods.find((x) => x.slug === mood);

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: TAB_SPACE, gap: 22 }}>
        <PageTitle title="อ่าน" subtitle={thaiDate()} />
        {motto !== null && (<View style={{ gap: 10 }}><T size={19} weight="700" accessibilityRole="header">หะดีษประจำวัน</T><HadithCard id={motto} hero /></View>)}

        <View style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ flex: 1 }}><Button title="มอตโต" icon="sunny-outline" onPress={() => router.push("/motto")} /></View>
          <View style={{ flex: 1 }}><Button title="Reels" icon="play-circle-outline" variant="primary" onPress={() => router.push("/reels")} /></View>
        </View>

        <Pressable onPress={() => router.push("/browse")} accessibilityRole="button" accessibilityLabel="อ่านตามเล่ม บุคอรี มุสลิม และอีก 4 คัมภีร์">
          {({ pressed }) => (
            <Surface style={{ padding: 16, flexDirection: "row", alignItems: "center", gap: 14, opacity: pressed ? 0.85 : 1 }}>
              <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: theme.accent + "1F", alignItems: "center", justifyContent: "center" }}><DecoIcon name="library-outline" size={24} color={theme.accent} /></View>
              <View style={{ flex: 1 }}><T weight="700">อ่านตามเล่ม</T><T size={14} muted>บุคอรี มุสลิม และอีก 4 คัมภีร์ แยกตามเล่มย่อย</T></View>
              <DecoIcon name="chevron-forward" size={20} color={theme.textMuted} />
            </Surface>
          )}
        </Pressable>

        {setup.openMode === "mood" && (
          <View style={{ gap: 12 }}>
            <View>
              <T size={19} weight="700">วันนี้รู้สึกอย่างไร</T>
              <T size={14} muted>แตะความรู้สึก แล้วเราจะเลือกหะดีษสั้นๆ ให้ 2 บท</T>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingRight: 8 }}>
              {moods.map((m) => {
                const on = mood === m.slug;
                return (
                  <Pressable key={m.slug} onPress={() => void pickMood(m.slug)} accessibilityRole="radio" accessibilityState={{ selected: on }} style={{ alignItems: "center", gap: 6, width: 72 }}>
                    <View style={{ borderRadius: 34, padding: 3, borderWidth: 2, borderColor: on ? theme.accent : "transparent" }}>
                      <Surface radius={30} style={{ width: 60, height: 60, alignItems: "center", justifyContent: "center" }}><T size={26}>{m.emoji}</T></Surface>
                    </View>
                    <T size={12} weight={on ? "700" : "500"} numberOfLines={1} style={{ color: on ? theme.accent : theme.text }}>{m.nameTh}</T>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* ข้อความปลอบใจสั้นๆ ก่อนหะดีษ (data/seed/moods.json) */}
        {cur?.comfortTh ? <T size={17} style={{ fontStyle: "italic", paddingHorizontal: 4 }}>“{cur.comfortTh}”</T> : null}
        {picks.map((p) => <HadithCard key={p.id} id={p.id} label={p.labelTh || (mood ? "เลือกให้สำหรับวันนี้" : "สุ่มให้วันนี้")} />)}
        {picks.length > 0 && <Button title="อีก 2 บท" icon="refresh" onPress={() => void more()} />}
      </ScrollView>
    </Screen>
  );
}
