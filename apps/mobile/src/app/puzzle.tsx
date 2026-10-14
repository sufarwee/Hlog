// ต่อภาพ v3 (รอบ ค): ชุดภาพ = กิจกรรมทางศาสนา (วาดเอง) + ประวัติศาสตร์อิสลาม (ภาพจริง Wikimedia) · 2 โหมด: ง่าย = สลับช่อง (เลือก 3/4/5) · ยาก = จิ๊กซอว์ชิ้นจริง
// เล่นจบ: ดาว + แต้ม + เรื่องราว (ประวัติจาก Wikipedia / หะดีษประจำภาพ) พร้อมที่มาของภาพและข้อความ
import React, { useEffect, useRef, useState } from "react";
import { Image, Modal, Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { correctCount, isSolved, jigsawStars, minSwaps, shuffleTiles, stars as calcStars, swapTiles, type HadithView } from "@hlog/core";
import { Button, Chip, CONTENT_MAX, DecoIcon, HeaderBar, Screen, Surface, T } from "@/components/ui";
import { Snippet } from "@/components/hadith/Snippet";
import { HistoryStory } from "@/components/HistoryStory";
import { JigsawBoard } from "@/components/JigsawBoard";
import { useRepo } from "@/data/HadithProvider";
import { useUserData } from "@/data/UserDataProvider";
import { useTheme } from "@/theme/ThemeProvider";
import { PUZZLE_IMAGES } from "@/lib/puzzle-images";
import { CAT_TH, HISTORY, historyImage, type HistoryCat, type HistoryItem } from "@/lib/history";
import { givePoints } from "@/lib/points";

type Item = { id: string; kind: "activity" | "history"; key: string; title: string; image: number; hadithId: number | null; history?: HistoryItem };
type Pack = "activity" | HistoryCat;
type Mode = "swap" | "jigsaw";
const PACKS: Pack[] = ["activity", "place", "science", "empire", "city", "quran", "thai"];
const packTh = (p: Pack) => (p === "activity" ? "กิจกรรมทางศาสนา" : CAT_TH[p]);

export default function Puzzle() {
  const router = useRouter();
  const { theme } = useTheme();
  const { repo } = useRepo();
  const ud = useUserData();
  const { width, height } = useWindowDimensions();
  const [activity, setActivity] = useState<Item[]>([]);
  const [prog, setProg] = useState<Record<string, number>>({});
  const [pack, setPack] = useState<Pack>("activity");
  const [sel, setSel] = useState<Item | null>(null);
  const [mode, setMode] = useState<Mode>("swap");
  const [grid, setGrid] = useState(3);
  const [play, setPlay] = useState<{ item: Item; mode: Mode; grid: number; seed: number } | null>(null);
  const [won, setWon] = useState<{ stars: 1 | 2 | 3; hadith: HadithView | null } | null>(null);
  // โหมดสลับช่อง
  const [state, setState] = useState<number[]>([]);
  const start = useRef<number[]>([]);
  const [pick, setPick] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [guide, setGuide] = useState(true);
  const [peek, setPeek] = useState(false);
  // จิ๊กซอว์
  const [secs, setSecs] = useState(0);
  const [placed, setPlaced] = useState(0);

  const history: Item[] = HISTORY.map((h) => ({ id: `h:${h.key}`, kind: "history", key: h.key, title: h.title_th, image: historyImage(h.key), hadithId: null, history: h }));
  const items = pack === "activity" ? activity : history.filter((h) => h.history!.cat === pack);
  const packs = PACKS.filter((p) => p === "activity" || history.some((h) => h.history!.cat === p));

  useEffect(() => {
    void repo.puzzles().then((r) => setActivity(r.map((x) => ({ id: `a:${x.key}`, kind: "activity" as const, key: x.key, title: x.titleTh, image: PUZZLE_IMAGES[x.key]!, hadithId: x.hadithId }))));
    void ud.getProgress("puzzle").then((p) => setProg(Object.fromEntries(p.map((x) => [x.levelId, x.stars]))));
  }, [repo, ud, won]);
  useEffect(() => { if (!play || play.mode !== "jigsaw" || won) return; const t = setInterval(() => setSecs((s) => s + 1), 1000); return () => clearInterval(t); }, [play, won]);

  const bestStars = (it: Item) => Math.max(prog[`swap:${it.key}`] ?? 0, prog[`jigsaw:${it.key}`] ?? 0, prog[it.key] ?? 0);

  function begin() {
    if (!sel) return;
    const seed = Math.floor(Math.random() * 1e6);
    if (mode === "swap") { const s = shuffleTiles(grid); start.current = s; setState(s); setPick(null); setMoves(0); setGuide(true); }
    setPeek(false); setSecs(0); setPlaced(0); setWon(null); setPlay({ item: sel, mode, grid, seed }); setSel(null);
  }
  async function finish(item: Item, m: Mode, g: number, score: number, st: 1 | 2 | 3) {
    await ud.recordResult("puzzle", `${m}:${item.key}`, score, st);
    void givePoints(ud, m === "jigsaw" ? "puzzle_jigsaw" : "puzzle_easy", item.key);
    setWon({ stars: st, hadith: item.hadithId ? await repo.getHadith(item.hadithId) : null });
  }
  async function tap(pos: number) {
    if (won || !play || play.mode !== "swap") return;
    if (pick === null) { setPick(pos); return; }
    if (pick === pos) { setPick(null); return; }
    const next = swapTiles(state, pick, pos), m = moves + 1;
    setState(next); setMoves(m); setPick(null);
    if (isSolved(next)) await finish(play.item, "swap", play.grid, Math.max(1, 100 - Math.max(0, m - minSwaps(start.current)) * 5), calcStars(m, start.current));
  }
  // เฉพาะ build ถ่ายภาพทดสอบ (EXPO_PUBLIC_E2E=1): ให้สคริปต์ "ทำให้เล่นจบ" ผ่านเส้นทางตัดสินเดียวกับของจริง
  useEffect(() => {
    if (process.env.EXPO_PUBLIC_E2E !== "1" || typeof window === "undefined") return;
    (window as any).__hlogSolve = () => {
      if (!play) return;
      if (play.mode === "swap") { setState(Array.from({ length: play.grid ** 2 }, (_, i) => i)); void finish(play.item, "swap", play.grid, 100, 3); } else void finish(play.item, "jigsaw", play.grid, 100, 3);
    };
    return () => { delete (window as any).__hlogSolve; };
  });

  const colW = (Math.min(width, CONTENT_MAX) - 40 - 14) / 2;
  const Stars = ({ n, size = 15 }: { n: number; size?: number }) => <View style={{ flexDirection: "row", gap: 2 }}>{[0, 1, 2].map((k) => <Ionicons key={k} name={k < n ? "star" : "star-outline"} size={size} color={theme.ornament ?? theme.accent} />)}</View>;

  // ---------- เล่น ----------
  if (play) {
    const { item } = play, back = () => { setPlay(null); setWon(null); };
    const swapBoard = Math.min(width - 40, CONTENT_MAX - 40, height - 300), gap = 4, tile = (swapBoard - 16 - gap * (play.grid - 1)) / play.grid;
    const jigSize = Math.max(220, Math.min(width - 40, CONTENT_MAX - 40, (height - 340) / 1.62));
    return (
      <Screen>
        <ScrollView scrollEnabled={!!won || play.mode === "swap"} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, gap: 14, alignItems: "center" }}>
          <View style={{ width: "100%" }}><HeaderBar title={item.title} onBack={back} /></View>
          {!won && <T muted size={14}>{play.mode === "swap" ? `ถูกที่แล้ว ${correctCount(state)}/${state.length} · สลับ ${moves} ครั้ง` : `วางแล้ว ${placed}/${play.grid ** 2} ชิ้น · ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`}</T>}

          {won ? (
            <View style={{ width: "100%", gap: 14 }}>
              <Image source={item.image} style={{ width: Math.min(width - 40, CONTENT_MAX - 40), height: Math.min(width - 40, CONTENT_MAX - 40), borderRadius: 18, alignSelf: "center" }} accessibilityLabel={item.title} />
              <Surface style={{ padding: 18, alignItems: "center", gap: 6 }}><Stars n={won.stars} size={34} /><T weight="800" size={20}>ต่อสำเร็จ</T></Surface>
              {item.history ? <HistoryStory item={item.history} /> : won.hadith ? (<>
                <T weight="700">หะดีษเกี่ยวกับ{item.title}</T>
                <Snippet ar={won.hadith.matnAr ?? won.hadith.textAr} text={won.hadith.local?.text ?? won.hadith.en?.text} compact />
                <T size={13} muted>{won.hadith.hadithNo ? `${won.hadith.collectionName.th} ${won.hadith.hadithNo}` : won.hadith.refLabel}</T>
                <Button title="อ่านบทเต็ม" variant="secondary" onPress={() => router.push(`/hadith/${won.hadith!.id}`)} />
              </>) : null}
              <Button title="ต่อภาพอื่น" variant="primary" onPress={back} />
            </View>
          ) : play.mode === "swap" ? (
            <>
              <Surface radius={20} style={{ padding: 8 }}>
                <View style={{ width: swapBoard - 16, height: swapBoard - 16, flexDirection: "row", flexWrap: "wrap", gap }}>
                  {state.map((piece, p) => {
                    const r = Math.floor(piece / play.grid), c = piece % play.grid, ok = piece === p, on = pick === p;
                    return (
                      <Pressable key={p} onPress={() => void tap(p)} accessibilityRole="button" accessibilityLabel={`ช่อง ${p + 1}${on ? " (เลือกอยู่)" : ""}`} style={{ width: tile, height: tile, borderRadius: 10, overflow: "hidden", transform: [{ scale: on ? 0.92 : 1 }] }}>
                        <Image source={item.image} style={{ position: "absolute", width: tile * play.grid, height: tile * play.grid, left: -c * tile, top: -r * tile }} />
                        {on && <View pointerEvents="none" style={{ position: "absolute", inset: 0, borderRadius: 10, borderWidth: 3, borderColor: theme.accent }} />}
                        {guide && ok && <View pointerEvents="none" style={{ position: "absolute", right: 4, top: 4, width: 18, height: 18, borderRadius: 9, backgroundColor: theme.ok, alignItems: "center", justifyContent: "center" }}><Ionicons name="checkmark" size={13} color={theme.onAccent} /></View>}
                      </Pressable>
                    );
                  })}
                  {peek && <Image source={item.image} style={{ position: "absolute", width: swapBoard - 16, height: swapBoard - 16, borderRadius: 10 }} />}
                </View>
              </Surface>
              <View style={{ flexDirection: "row", gap: 8, width: "100%" }}>
                <View style={{ flex: 1 }}><Button compact title="ภาพเต็ม" icon="eye-outline" onPress={() => { setPeek(true); setTimeout(() => setPeek(false), 2500); }} /></View>
                <View style={{ flex: 1 }}><Button compact title="ตัวช่วย" variant={guide ? "primary" : "secondary"} icon="checkmark-done-outline" onPress={() => setGuide(!guide)} /></View>
                <View style={{ flex: 1 }}><Button compact title="สลับใหม่" icon="shuffle" onPress={() => { const s = shuffleTiles(play.grid); start.current = s; setState(s); setMoves(0); setPick(null); }} /></View>
              </View>
            </>
          ) : (
            <>
              <JigsawBoard key={`${play.seed}-${play.grid}`} source={item.image} grid={play.grid} size={jigSize} seed={play.seed} peek={peek} onProgress={(d) => setPlaced(d)}
                onSolved={() => void finish(item, "jigsaw", play.grid, Math.max(1, 200 - secs), jigsawStars(secs, play.grid ** 2))} />
              <View style={{ flexDirection: "row", gap: 8, width: "100%" }}>
                <View style={{ flex: 1 }}><Button compact title="ภาพเต็ม" icon="eye-outline" onPress={() => { setPeek(true); setTimeout(() => setPeek(false), 2500); }} /></View>
                <View style={{ flex: 1 }}><Button compact title="เริ่มใหม่" icon="refresh" onPress={() => { setSecs(0); setPlaced(0); setPlay({ ...play, seed: Math.floor(Math.random() * 1e6) }); }} /></View>
              </View>
              <T size={12} muted style={{ textAlign: "center" }}>ลากชิ้นจากถาดด้านล่างไปวางบนกระดาน — ใกล้ตำแหน่งที่ถูกแล้วชิ้นจะล็อกเอง</T>
            </>
          )}
        </ScrollView>
      </Screen>
    );
  }

  // ---------- เลือกภาพ ----------
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48, gap: 16 }}>
        <HeaderBar title="ต่อภาพ" />
        <T muted>ต่อภาพให้สมบูรณ์ แล้วอ่านเรื่องราวของภาพนั้น · ง่าย = สลับช่อง · ยาก = จิ๊กซอว์</T>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {packs.map((p) => <Chip key={p} label={packTh(p)} selected={pack === p} onPress={() => setPack(p)} />)}
        </ScrollView>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14 }}>
          {items.map((it) => (
            <Pressable key={it.id} onPress={() => { setSel(it); setMode("swap"); setGrid(3); }} accessibilityRole="button" accessibilityLabel={it.title} style={{ width: colW }}>
              {({ pressed }) => (
                <Surface radius={20} style={{ padding: 8, gap: 8, opacity: pressed ? 0.85 : 1 }}>
                  <Image source={it.image} style={{ width: colW - 16, height: colW - 16, borderRadius: 14 }} />
                  <View style={{ paddingHorizontal: 4, paddingBottom: 4, gap: 4, minHeight: 56 }}>
                    <T size={14} weight="700" numberOfLines={2}>{it.title}</T>
                    {bestStars(it) ? <Stars n={bestStars(it)} /> : <T size={12} muted>ยังไม่เคยต่อ</T>}
                  </View>
                </Surface>
              )}
            </Pressable>
          ))}
        </View>
        {pack !== "activity" && <T size={12} muted>ภาพจาก Wikimedia Commons · ข้อความจาก Wikipedia — ดูผู้สร้างและสัญญาอนุญาตของแต่ละภาพได้หลังต่อเสร็จ</T>}
      </ScrollView>

      <Modal visible={!!sel} transparent animationType="slide" onRequestClose={() => setSel(null)} statusBarTranslucent>
        <Pressable accessibilityLabel="ปิด" style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.35)", justifyContent: "flex-end" }} onPress={() => setSel(null)}>
          <Pressable accessible={false} onPress={() => {}}>
            <Surface blur radius={28} style={{ margin: 12, padding: 20, gap: 14, alignSelf: "center", width: "100%", maxWidth: 560 }}>
              {sel && (<>
                <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
                  <Image source={sel.image} style={{ width: 72, height: 72, borderRadius: 14 }} />
                  <View style={{ flex: 1 }}><T weight="700" numberOfLines={3}>{sel.title}</T></View>
                </View>
                <T size={13} muted weight="700">โหมด</T>
                <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                  <Chip label="ง่าย · สลับช่อง" selected={mode === "swap"} onPress={() => setMode("swap")} />
                  <Chip label="ยาก · จิ๊กซอว์" selected={mode === "jigsaw"} onPress={() => setMode("jigsaw")} />
                </View>
                <T size={13} muted weight="700">{mode === "swap" ? "จำนวนช่อง" : "จำนวนชิ้น"}</T>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  {[3, 4, 5].map((g) => <Chip key={g} label={`${g * g}${mode === "swap" ? " ช่อง" : " ชิ้น"}`} selected={grid === g} onPress={() => setGrid(g)} />)}
                </View>
                <Button title="เริ่ม" variant="primary" icon="play" onPress={begin} />
              </>)}
            </Surface>
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}
