// ต่อภาพกิจกรรมทางศาสนา (สำหรับเด็ก): แตะ 2 ช่องเพื่อสลับ · ต่อสำเร็จแล้วอ่านหะดีษสั้น (docs/design/puzzle.md) — ไม่ต้องอ่านออกก็ทำได้ · v2: ช่องแยกชัด มีระยะห่าง
import React, { useEffect, useRef, useState } from "react";
import { Image, Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { useRouter } from "expo-router";
import { correctCount, isSolved, minSwaps, shuffleTiles, stars as calcStars, swapTiles, type HadithView } from "@hlog/core";
import { Ionicons } from "@expo/vector-icons";
import { Button, HeaderBar, Screen, Surface, T } from "@/components/ui";
import { Snippet } from "@/components/hadith/Snippet";
import { useRepo } from "@/data/HadithProvider";
import { useUserData } from "@/data/UserDataProvider";
import { useTheme } from "@/theme/ThemeProvider";
import { PUZZLE_IMAGES } from "@/lib/puzzle-images";

type Item = { id: number; key: string; titleTh: string; titleEn: string; grid: number; hadithId: number | null };

export default function Puzzle() {
  const router = useRouter();
  const { theme } = useTheme();
  const { repo } = useRepo();
  const ud = useUserData();
  const { width } = useWindowDimensions();
  const board = Math.min(width - 40 - 16, 440);   // หักขอบกรอบกระดาน (padding 8×2)
  const GAP = 4;
  const [items, setItems] = useState<Item[]>([]);
  const [prog, setProg] = useState<Record<string, number>>({});
  const [cur, setCur] = useState<Item | null>(null);
  const [state, setState] = useState<number[]>([]);
  const start = useRef<number[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [peek, setPeek] = useState(false);
  const [guide, setGuide] = useState(true);
  const [won, setWon] = useState<{ stars: 1 | 2 | 3; hadith: HadithView | null } | null>(null);

  useEffect(() => {
    void repo.puzzles().then(setItems);
    void ud.getProgress("puzzle").then((p) => setProg(Object.fromEntries(p.map((x) => [x.levelId, x.stars]))));
  }, [repo, ud, won]);

  function open(it: Item) { const s = shuffleTiles(it.grid); start.current = s; setState(s); setCur(it); setSel(null); setMoves(0); setWon(null); setPeek(false); }
  async function tap(pos: number) {
    if (won || !cur) return;
    if (sel === null) { setSel(pos); return; }
    if (sel === pos) { setSel(null); return; }
    const next = swapTiles(state, sel, pos), m = moves + 1;
    setState(next); setMoves(m); setSel(null);
    if (isSolved(next)) await finish(cur, m);
  }
  /** ทางเดียวที่ใช้ตัดสินชนะ (ของจริงและตัวช่วยพัฒนาใช้ร่วมกัน) */
  async function finish(it: Item, m: number) {
    const st = calcStars(m, start.current);
    await ud.recordResult("puzzle", it.key, Math.max(1, 100 - Math.max(0, m - minSwaps(start.current)) * 5), st);
    setWon({ stars: st, hadith: it.hadithId ? await repo.getHadith(it.hadithId) : null });
  }
  // เฉพาะ build ถ่ายภาพทดสอบ (EXPO_PUBLIC_E2E=1): ให้สคริปต์ "ทำให้ต่อสำเร็จ" ผ่านเส้นทางตัดสินชนะเดียวกับของจริง
  useEffect(() => {
    if (process.env.EXPO_PUBLIC_E2E !== "1" || typeof window === "undefined") return;   // เปิดเฉพาะตอน build เพื่อถ่ายภาพทดสอบ (ไม่เปิดใน build จริง)
    (window as any).__hlogSolve = () => { if (cur) { setState(cur ? Array.from({ length: cur.grid * cur.grid }, (_, i) => i) : []); void finish(cur, minSwaps(start.current)); } };
    return () => { delete (window as any).__hlogSolve; };
  });

  const tile = cur ? (board - GAP * (cur.grid - 1)) / cur.grid : 0;
  const Stars = ({ n, size = 16 }: { n: number; size?: number }) => (
    <View style={{ flexDirection: "row", gap: 2 }}>{[0, 1, 2].map((k) => <Ionicons key={k} name={k < n ? "star" : "star-outline"} size={size} color={theme.ornament ?? theme.accent} />)}</View>
  );
  const colW = (Math.min(width, 520) - 40 - 14) / 2;
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48, gap: 16 }}>
        <View style={{ marginHorizontal: -0 }}>
          {cur ? <HeaderBarBack title={cur.titleTh} onBack={() => setCur(null)} /> : <HeaderBar title="ต่อภาพกิจกรรม" />}
        </View>
        {!cur ? (
          <View style={{ gap: 14 }}>
            <T muted>แตะ 2 ช่องเพื่อสลับตำแหน่ง ต่อให้เป็นภาพเดียวกัน แล้วอ่านหะดีษสั้นๆ ของกิจกรรมนั้น</T>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14 }}>
              {items.map((it) => (
                <Pressable key={it.id} onPress={() => open(it)} accessibilityRole="button" accessibilityLabel={it.titleTh} style={{ width: colW }}>
                  {({ pressed }) => (
                    <Surface radius={20} style={{ padding: 8, gap: 8, opacity: pressed ? 0.85 : 1 }}>
                      <Image source={PUZZLE_IMAGES[it.key]} style={{ width: colW - 16, height: colW - 16, borderRadius: 14 }} />
                      <View style={{ paddingHorizontal: 4, paddingBottom: 4, gap: 4 }}>
                        <T size={15} weight="700" numberOfLines={1}>{it.titleTh}</T>
                        {prog[it.key] ? <Stars n={prog[it.key]!} /> : <T size={13} muted>{it.grid}×{it.grid} ช่อง</T>}
                      </View>
                    </Surface>
                  )}
                </Pressable>
              ))}
            </View>
          </View>
        ) : (
          <View style={{ gap: 14, alignItems: "center" }}>
            <T muted size={14}>ถูกที่แล้ว {correctCount(state)}/{state.length} · สลับ {moves} ครั้ง</T>
            <Surface radius={20} style={{ padding: won ? 0 : 8 }}>
              <View style={{ width: board, height: board, flexDirection: "row", flexWrap: "wrap", gap: won ? 0 : GAP }}>
                {state.map((piece, pos) => {
                  const r = Math.floor(piece / cur.grid), c = piece % cur.grid, ok = piece === pos, on = sel === pos;
                  const t = won ? board / cur.grid : tile;
                  return (
                    <Pressable key={pos} onPress={() => void tap(pos)} accessibilityRole="button" accessibilityLabel={`ช่อง ${pos + 1}${on ? " (เลือกอยู่)" : ""}`}
                      style={{ width: t, height: t, borderRadius: won ? 0 : 10, overflow: "hidden", transform: [{ scale: on ? 0.92 : 1 }] }}>
                      <Image source={PUZZLE_IMAGES[cur.key]} style={{ position: "absolute", width: t * cur.grid, height: t * cur.grid, left: -c * t, top: -r * t }} />
                      {!won && <View pointerEvents="none" style={{ position: "absolute", inset: 0, borderRadius: 10, borderWidth: on ? 3 : 0, borderColor: theme.accent }} />}
                      {!won && guide && ok && <View pointerEvents="none" style={{ position: "absolute", right: 4, top: 4, width: 18, height: 18, borderRadius: 9, backgroundColor: theme.ok, alignItems: "center", justifyContent: "center" }}><Ionicons name="checkmark" size={13} color={theme.onAccent} /></View>}
                    </Pressable>
                  );
                })}
                {peek && <Image source={PUZZLE_IMAGES[cur.key]} style={{ position: "absolute", width: board, height: board, borderRadius: 10 }} />}
              </View>
            </Surface>
            {!won && (
              <View style={{ flexDirection: "row", gap: 8, width: "100%" }}>
                <View style={{ flex: 1 }}><Button compact title="ภาพเต็ม" icon="eye-outline" onPress={() => { setPeek(true); setTimeout(() => setPeek(false), 2500); }} /></View>
                <View style={{ flex: 1 }}><Button compact title="ตัวช่วย" variant={guide ? "primary" : "secondary"} icon="checkmark-done-outline" onPress={() => setGuide(!guide)} /></View>
                <View style={{ flex: 1 }}><Button compact title="สลับใหม่" icon="shuffle" onPress={() => open(cur)} /></View>
              </View>
            )}
            {won && (
              <View style={{ gap: 12, width: "100%" }}>
                <Surface style={{ padding: 18, alignItems: "center", gap: 6 }}>
                  <Stars n={won.stars} size={34} />
                  <T weight="800" size={20}>ต่อสำเร็จ</T>
                </Surface>
                {won.hadith && (<>
                  <T weight="700">หะดีษเกี่ยวกับ{cur.titleTh}</T>
                  <Snippet ar={won.hadith.matnAr ?? won.hadith.textAr} text={won.hadith.local?.text ?? won.hadith.en?.text} compact />
                  <T size={13} muted>{won.hadith.hadithNo ? `${won.hadith.collectionName.th} ${won.hadith.hadithNo}` : won.hadith.refLabel}</T>
                  <Button title="อ่านบทเต็ม" variant="secondary" onPress={() => router.push(`/hadith/${won.hadith!.id}`)} />
                </>)}
                <Button title="ต่อภาพอื่น" variant="primary" onPress={() => setCur(null)} />
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

/** หัวจอระหว่างต่อภาพ: ปุ่มกลับไปหน้ารายการภาพ (ไม่ออกจากหน้าจอ) */
function HeaderBarBack({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <View style={{ flex: 1 }}><HeaderBar title={title} /></View>
      <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="กลับไปเลือกภาพ" style={{ position: "absolute", left: 0, top: 4, width: 48, height: 48 }} />
    </View>
  );
}
