// จับผิดภาพ: ภาพซ้าย/บน = ต้นฉบับ · ภาพขวา/ล่าง = ต้นฉบับ + จุดต่าง 5 จุด (กลับซ้ายขวา / เลื่อน / ขยาย / ย้อมสี ทับเป็นวงกลม) — แตะจุดที่ต่างบนภาพใดก็ได้
// ใช้ชุดภาพประวัติศาสตร์เดียวกับต่อภาพ · จบแล้วได้ดาว + แต้ม + เรื่องราวของภาพ
import React, { useEffect, useMemo, useState } from "react";
import { Image, Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import Svg, { ClipPath, Circle, Defs, G, Image as SvgImage } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import { hitDiff, pickDiffs, spotStars, type Diff } from "@hlog/core";
import { Button, Chip, CONTENT_MAX, HeaderBar, Screen, Surface, T } from "@/components/ui";
import { HistoryStory } from "@/components/HistoryStory";
import { useUserData } from "@/data/UserDataProvider";
import { useTheme } from "@/theme/ThemeProvider";
import { CAT_TH, HISTORY, historyImage, type HistoryItem } from "@/lib/history";
import { givePoints } from "@/lib/points";
import { toast } from "@/lib/toast";

const COUNT = 5;

/** ภาพที่มีจุดต่างวาดทับ (ใช้ภาพต้นฉบับเดียวกัน ตัดเป็นวงกลมแล้วแก้) */
function ModifiedImage({ source, size, diffs, found, hintId }: { source: number; size: number; diffs: Diff[]; found: ReadonlySet<number>; hintId: number | null }) {
  const { theme } = useTheme();
  return (
    <Svg width={size} height={size}>
      <Defs>{diffs.map((d) => <ClipPath key={d.id} id={`sd${d.id}`}><Circle cx={d.x * size} cy={d.y * size} r={d.r * size} /></ClipPath>)}</Defs>
      <SvgImage href={source} x={0} y={0} width={size} height={size} preserveAspectRatio="xMidYMid slice" />
      {diffs.map((d) => {
        const cx = d.x * size, cy = d.y * size, r = d.r * size;
        const img = <SvgImage href={source} x={0} y={0} width={size} height={size} preserveAspectRatio="xMidYMid slice" />;
        if (d.type === "mirror") return <G key={d.id} clipPath={`url(#sd${d.id})`}><G transform={`translate(${2 * cx} 0) scale(-1 1)`}>{img}</G></G>;
        if (d.type === "shift") return <G key={d.id} clipPath={`url(#sd${d.id})`}><G transform={`translate(${r * 0.75} ${r * 0.25})`}>{img}</G></G>;
        if (d.type === "zoom") { const s = 1.4; return <G key={d.id} clipPath={`url(#sd${d.id})`}><G transform={`translate(${cx * (1 - s)} ${cy * (1 - s)}) scale(${s})`}>{img}</G></G>; }
        return <Circle key={d.id} cx={cx} cy={cy} r={r} fill="rgba(210,70,60,0.40)" />;      // ย้อมสี
      })}
      {diffs.filter((d) => found.has(d.id) || d.id === hintId).map((d) => <Circle key={`f${d.id}`} cx={d.x * size} cy={d.y * size} r={d.r * size + 4} fill="none" stroke={found.has(d.id) ? theme.ok : theme.ornament ?? theme.accent} strokeWidth={4} strokeDasharray={found.has(d.id) ? undefined : "6 5"} />)}
    </Svg>
  );
}

export default function SpotDiff() {
  const { theme } = useTheme();
  const ud = useUserData();
  const { width, height } = useWindowDimensions();
  const [item, setItem] = useState<HistoryItem | null>(null);
  const [diffs, setDiffs] = useState<Diff[]>([]);
  const [found, setFound] = useState<Set<number>>(new Set());
  const [wrong, setWrong] = useState(0);
  const [hints, setHints] = useState(0);
  const [hintId, setHintId] = useState<number | null>(null);
  const [stars, setStars] = useState<1 | 2 | 3 | null>(null);
  const [prog, setProg] = useState<Record<string, number>>({});
  const items = useMemo(() => HISTORY.filter((h) => h.spot.length >= COUNT), []);
  useEffect(() => { void ud.getProgress("spotdiff" as never).then((p) => setProg(Object.fromEntries(p.map((x) => [x.levelId, x.stars])))); }, [ud, stars]);

  const wide = width >= 700;
  const size = Math.floor(wide ? Math.min((Math.min(width, 960) - 60) / 2, height - 260) : Math.min(width - 40, (height - 300) / 2));
  function begin(it: HistoryItem) { setItem(it); setDiffs(pickDiffs(it.spot, COUNT, Math.floor(Math.random() * 1e6))); setFound(new Set()); setWrong(0); setHints(0); setHintId(null); setStars(null); }

  async function onTap(e: { nativeEvent: { locationX: number; locationY: number } }) {
    if (!item || stars) return;
    const id = hitDiff(diffs, found, e.nativeEvent.locationX / size, e.nativeEvent.locationY / size);
    if (id == null) { setWrong((w) => w + 1); return; }
    const next = new Set(found).add(id); setFound(next); setHintId(null);
    if (next.size === diffs.length) {
      const st = spotStars(wrong, hints); setStars(st);
      await ud.recordResult("spotdiff" as never, item.key, Math.max(1, 100 - wrong * 5 - hints * 10), st);
      void givePoints(ud, "spotdiff", item.key);
    }
  }
  // เฉพาะ build ถ่ายภาพทดสอบ (EXPO_PUBLIC_E2E=1)
  useEffect(() => {
    if (process.env.EXPO_PUBLIC_E2E !== "1" || typeof window === "undefined") return;
    (window as any).__hlogSpotSolve = async () => { if (!item) return; setFound(new Set(diffs.map((d) => d.id))); setStars(3); await ud.recordResult("spotdiff", item.key, 100, 3); void givePoints(ud, "spotdiff", item.key); };
    return () => { delete (window as any).__hlogSpotSolve; };
  });
  function hint() { const d = diffs.find((x) => !found.has(x.id)); if (!d) return; setHints((h) => h + 1); setHintId(d.id); setTimeout(() => setHintId(null), 2500); toast("ใช้คำใบ้ — ดาวอาจลดลง"); }

  const Stars = ({ n, s = 15 }: { n: number; s?: number }) => <View style={{ flexDirection: "row", gap: 2 }}>{[0, 1, 2].map((k) => <Ionicons key={k} name={k < n ? "star" : "star-outline"} size={s} color={theme.ornament ?? theme.accent} />)}</View>;

  if (item) {
    const board = (
      <View style={{ flexDirection: wide ? "row" : "column", gap: 12, alignItems: "center" }}>
        <Surface radius={16} style={{ padding: 4 }}><Pressable onPress={onTap} accessibilityLabel="ภาพต้นฉบับ (แตะจุดที่ต่าง)"><Image source={historyImage(item.key)} style={{ width: size, height: size, borderRadius: 12 }} /></Pressable></Surface>
        <Surface radius={16} style={{ padding: 4 }}><Pressable onPress={onTap} accessibilityLabel="ภาพที่มีจุดต่าง (แตะจุดที่ต่าง)"><ModifiedImage source={historyImage(item.key)} size={size} diffs={diffs} found={found} hintId={hintId} /></Pressable></Surface>
      </View>
    );
    return (
      <Screen>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, gap: 14, alignItems: "center" }}>
          <View style={{ width: "100%" }}><HeaderBar title="จับผิดภาพ" onBack={() => setItem(null)} /></View>
          <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
            {diffs.map((d) => <Ionicons key={d.id} name={found.has(d.id) ? "checkmark-circle" : "ellipse-outline"} size={22} color={found.has(d.id) ? theme.ok : theme.textMuted} />)}
            <T size={14} muted>เจอแล้ว {found.size}/{diffs.length}{wrong ? ` · แตะผิด ${wrong}` : ""}</T>
          </View>
          {board}
          {!stars ? (
            <View style={{ flexDirection: "row", gap: 8, width: "100%", maxWidth: 480 }}>
              <View style={{ flex: 1 }}><Button compact title="คำใบ้" icon="bulb-outline" onPress={hint} /></View>
              <View style={{ flex: 1 }}><Button compact title="ภาพใหม่" icon="refresh" onPress={() => begin(item)} /></View>
            </View>
          ) : (
            <View style={{ width: "100%", gap: 14 }}>
              <Surface style={{ padding: 18, alignItems: "center", gap: 6 }}><Stars n={stars} s={34} /><T weight="800" size={20}>เจอครบทุกจุด</T></Surface>
              <HistoryStory item={item} />
              <Button title="เลือกภาพอื่น" variant="primary" onPress={() => setItem(null)} />
            </View>
          )}
          {!stars && <T size={12} muted style={{ textAlign: "center" }}>แตะจุดที่ภาพสองใบต่างกันบนภาพใดภาพหนึ่ง</T>}
        </ScrollView>
      </Screen>
    );
  }

  const colW = (Math.min(width, CONTENT_MAX) - 40 - 14) / 2;
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48, gap: 16 }}>
        <HeaderBar title="จับผิดภาพ" />
        <T muted>มีจุดต่าง {COUNT} จุดในภาพสองใบ หาให้เจอ แล้วอ่านเรื่องราวของภาพนั้น</T>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14 }}>
          {items.map((it) => (
            <Pressable key={it.key} onPress={() => begin(it)} accessibilityRole="button" accessibilityLabel={it.title_th} style={{ width: colW }}>
              {({ pressed }) => (
                <Surface radius={20} style={{ padding: 8, gap: 8, opacity: pressed ? 0.85 : 1 }}>
                  <Image source={historyImage(it.key)} style={{ width: colW - 16, height: colW - 16, borderRadius: 14 }} />
                  <View style={{ paddingHorizontal: 4, paddingBottom: 4, gap: 4, minHeight: 56 }}>
                    <T size={14} weight="700" numberOfLines={2}>{it.title_th}</T>
                    {prog[it.key] ? <Stars n={prog[it.key]!} /> : <T size={12} muted>{CAT_TH[it.cat]}</T>}
                  </View>
                </Surface>
              )}
            </Pressable>
          ))}
        </View>
        <T size={12} muted>ภาพจาก Wikimedia Commons · ข้อความจาก Wikipedia</T>
      </ScrollView>
    </Screen>
  );
}
