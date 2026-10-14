// บัตรทบทวนหะดีษ (ทบทวนเว้นระยะ) — v2 (ui-v2-brief.md): เลือกด้านหน้าได้ อาหรับ/อังกฤษ/ไทย · คำใบ้ก่อนเฉลย (หมวด → คำสำคัญจากคำแปลจริง) · ตอบ ยาก/พอได้/ง่าย
// (บัตร "คำศัพท์" รอแหล่งพจนานุกรมที่เจ้าของอนุมัติ — D-028)
import React, { useCallback, useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { epochDay, hintKeywords, type HadithView, type SrsAnswer } from "@hlog/core";
import { Ar, Button, Chip, HeaderBar, NoticeBanner, Pill, Screen, Surface, T } from "@/components/ui";
import { GradeBadge } from "@/components/hadith/GradeBadge";
import { useRepo } from "@/data/HadithProvider";
import { useUserData } from "@/data/UserDataProvider";
import { useTheme } from "@/theme/ThemeProvider";
import { useApp } from "@/state/app";
import { kvGet, kvSet } from "@/lib/kv";

type Front = "ar" | "en" | "local";
const LANG_NAME: Record<string, string> = { th: "ไทย", vi: "เวียดนาม", zh: "จีน", ja: "ญี่ปุ่น", km: "เขมร", my: "พม่า", ms: "มาเลย์", id: "อินโดนีเซีย" };

export default function Cards() {
  const { theme } = useTheme();
  const { repo } = useRepo();
  const { setup } = useApp();
  const ud = useUserData();
  const today = epochDay();
  const [queue, setQueue] = useState<number[]>([]);
  const [total, setTotal] = useState(0);
  const [done, setDone] = useState(0);
  const [h, setH] = useState<HadithView | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [hints, setHints] = useState(0);
  const [front, setFront] = useState<Front>("ar");
  const [loaded, setLoaded] = useState(false);
  const localName = LANG_NAME[setup.localLang];

  useEffect(() => { void kvGet<Front>("cardFront", "ar").then(setFront); }, []);
  const chooseFront = (f: Front) => { setFront(f); setHints(0); setFlipped(false); void kvSet("cardFront", f); };

  const load = useCallback(async () => {
    const due = await ud.dueToday(today, 20);
    setQueue(due.map((c) => c.hadithId)); setTotal((await ud.listCards()).length); setDone(0); setFlipped(false); setHints(0); setLoaded(true);
  }, [ud, today]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { setH(null); if (queue[0] != null) void repo.getHadith(queue[0]).then(setH); }, [queue, repo]);

  async function rate(a: SrsAnswer) {
    const id = queue[0]; if (id == null) return;
    await ud.reviewCard(id, a, today);
    setQueue((q) => q.slice(1)); setDone((d) => d + 1); setFlipped(false); setHints(0);
    if (queue.length === 1) await ud.recordResult("flashcard", "daily", done + 1, 3);
  }
  async function addStarter() { for (const id of await repo.random(5)) await ud.addCard(id, today); await load(); }

  // ด้านหน้าที่ใช้ได้จริงของบทนี้ (ไม่มีภาษานั้น → ใช้อาหรับ)
  const f: Front = h && ((front === "en" && !h.en) || (front === "local" && !h.local)) ? "ar" : front;
  const arText = h ? h.matnAr ?? h.textAr : "";
  const enKeys = h?.en ? hintKeywords(h.en.text, 3) : [];
  const hintLines = h ? [
    [h.topics.length ? `หมวด: ${h.topics.slice(0, 2).map((t) => t.name).join(" · ")}` : null, `${h.collectionName.th}`].filter(Boolean).join("  ·  "),
    ...(enKeys.length ? [`คำสำคัญ: ${enKeys.join(" · ")}`] : []),
  ] : [];

  return (
    <Screen>
      <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48, gap: 14 }}>
        <HeaderBar title="บัตรทบทวน" />

        {!loaded ? <T muted>กำลังโหลด…</T> : total === 0 ? (
          <Surface style={{ padding: 20, gap: 12 }}>
            <T weight="700" size={19}>ยังไม่มีบัตร</T>
            <T muted>กด "ทำเป็นบัตร" ในหน้าอ่านหะดีษ ระบบจะนัดให้กลับมาทบทวนตอนที่ใกล้จะลืม</T>
            <Button title="เริ่มด้วยบัตร 5 บท" icon="add" variant="primary" onPress={() => void addStarter()} />
          </Surface>
        ) : queue.length === 0 ? (
          <Surface style={{ padding: 24, gap: 10, alignItems: "center" }}>
            <Ionicons name="checkmark-circle" size={48} color={theme.ok} />
            <T weight="800" size={20}>วันนี้ทบทวนครบแล้ว</T>
            <T muted style={{ textAlign: "center" }}>มีบัตรทั้งหมด {total} ใบ · ระบบจะเตือนเมื่อถึงเวลาทบทวนครั้งถัดไป</T>
            <Button title="เพิ่มบัตร 5 บท" icon="add" variant="secondary" onPress={() => void addStarter()} />
          </Surface>
        ) : h && (
          <View style={{ gap: 14 }}>
            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <T size={13} muted weight="700">ด้านหน้า</T>
              <Chip label="อาหรับ" selected={front === "ar"} onPress={() => chooseFront("ar")} />
              <Chip label="English" selected={front === "en"} onPress={() => chooseFront("en")} />
              {localName && <Chip label={localName} selected={front === "local"} onPress={() => chooseFront("local")} />}
            </View>
            <View style={{ height: 4, borderRadius: 2, backgroundColor: theme.line }}>
              <View style={{ width: `${(done / (done + queue.length)) * 100}%`, height: 4, borderRadius: 2, backgroundColor: theme.accent }} />
            </View>
            <T size={13} muted>เหลือ {queue.length} ใบ · ทำแล้ว {done}{f !== front ? " · บทนี้ไม่มีภาษาที่เลือก แสดงอาหรับแทน" : ""}</T>

            {/* ด้านหน้า */}
            <Surface style={{ padding: 22, gap: 14, minHeight: 200, justifyContent: "center" }}>
              {f === "ar" ? <Ar size={26}>{arText}</Ar> : <T size={19} weight="500" style={{ lineHeight: 32 }}>{f === "en" ? h.en!.text : h.local!.text}</T>}
            </Surface>

            {!flipped && (<>
              {hintLines.slice(0, hints).map((x, k) => (
                <View key={k} style={{ flexDirection: "row", gap: 8, alignItems: "flex-start" }}>
                  <Ionicons name="bulb-outline" size={18} color={theme.ornament ?? theme.accent} style={{ marginTop: 3 }} />
                  <T size={15} style={{ flex: 1 }}>{x}</T>
                </View>
              ))}
              <View style={{ flexDirection: "row", gap: 10 }}>
                {hints < hintLines.length && <View style={{ flex: 1 }}><Button title={hints === 0 ? "ขอคำใบ้" : "ใบ้เพิ่ม"} icon="bulb-outline" onPress={() => setHints(hints + 1)} /></View>}
                <View style={{ flex: 1 }}><Button title="ดูเฉลย" variant={hints >= Math.min(1, hintLines.length) ? "primary" : "secondary"} onPress={() => setFlipped(true)} /></View>
              </View>
            </>)}

            {/* ด้านหลัง: ภาษาที่ไม่ได้อยู่ด้านหน้า */}
            {flipped && (<>
              {f !== "ar" && <Surface style={{ padding: 18 }}><Ar size={24}>{arText}</Ar></Surface>}
              {(f !== "local" && h.local) || (f !== "en" && h.en) ? <NoticeBanner level={h.local?.disclaimerLevel ?? "soft"} compact /> : null}
              {f !== "local" && h.local && <Surface style={{ padding: 18, gap: 6 }}><T size={12} muted weight="700">{localName ?? ""}</T><T size={17} weight="500" style={{ lineHeight: 28 }}>{h.local.text}</T></Surface>}
              {f !== "en" && h.en && <Surface style={{ padding: 18, gap: 6 }}><T size={12} muted weight="700">ENGLISH</T><T size={16} style={{ lineHeight: 26 }}>{h.en.text}</T></Surface>}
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
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}
