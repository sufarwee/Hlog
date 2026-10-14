// Motto Mode: หะดีษประจำวันบทเดียว เต็มจอ เรียบ สงบ — อ่าน ฟัง เก็บ แชร์ (หรือไปต่อที่ Reels)
import React, { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import type { HadithView } from "@hlog/core";
import { Ar, Button, HeaderBar, NoticeBanner, Screen, T } from "@/components/ui";
import { Medallion } from "@/components/ornament";
import { GradeBadge } from "@/components/hadith/GradeBadge";
import { useRepo } from "@/data/HadithProvider";
import { useUserData } from "@/data/UserDataProvider";
import { useTheme } from "@/theme/ThemeProvider";
import { LANG_NAME, refLine, shareAsText } from "@/lib/share";
import { noVoiceMessage, speak, stopSpeaking } from "@/lib/speak";
import { givePoints } from "@/lib/points";

const today = () => new Date().toISOString().slice(0, 10);
const thaiDate = () => new Date().toLocaleDateString("th-TH", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

export default function Motto() {
  const router = useRouter();
  const { repo } = useRepo();
  const ud = useUserData();
  const { theme } = useTheme();
  const [h, setH] = useState<HadithView | null>(null);
  const [saved, setSaved] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => { (async () => { const id = (await repo.dailySet(today(), 1))[0] ?? (await repo.motto(today())); if (id != null) { setH(await repo.getHadith(id)); setSaved(await ud.isBookmarked(id)); void givePoints(ud, "motto", today()); } })(); return () => { stopSpeaking(); }; }, [repo, ud]);

  const tr = h?.local ?? h?.en ?? null, trLang = h?.local ? h.local.lang : "en";
  async function listen() { if (!h) return; setMsg(null); const r = await speak(h.matnAr ?? h.textAr, "ar"); if (r === "no-voice") setMsg(noVoiceMessage("อาหรับ")); }
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 28, paddingBottom: 56, gap: 22, flexGrow: 1 }}>
        <HeaderBar title="มอตโตประจำวัน" />
        <T size={14} muted style={{ textAlign: "center" }}>{thaiDate()}</T>
        {!h ? <T muted style={{ textAlign: "center" }}>กำลังโหลด…</T> : (<>
          <View style={{ alignItems: "center" }}><Medallion n={h.hadithNo ?? "•"} size={64} /></View>
          <Ar size={36} center style={{ lineHeight: 78 }}>{h.matnAr ?? h.textAr}</Ar>
          {tr && <T size={22} weight="500" style={{ textAlign: "center", lineHeight: 36 }}>{tr.text}</T>}
          <View style={{ alignItems: "center", gap: 8 }}>
            <T size={14} muted style={{ textAlign: "center" }}>{refLine(h)}</T>
            <GradeBadge grade={h.grade} size="sm" />
            {tr && <T size={12} muted style={{ textAlign: "center" }}>คำแปลภาษา{LANG_NAME[trLang] ?? trLang} · ที่มา: {(h.sources.local ?? h.sources.en)?.name}</T>}
          </View>
          {tr && <NoticeBanner level={h.local?.disclaimerLevel ?? "soft"} compact />}
          <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
            <Button compact title="ฟัง" icon="volume-high" onPress={() => void listen()} />
            <Button compact title={saved ? "เก็บแล้ว" : "เก็บไว้"} icon={saved ? "bookmark" : "bookmark-outline"} variant={saved ? "primary" : "secondary"} onPress={async () => setSaved(await ud.toggleBookmark(h.id))} />
            <Button compact title="แชร์" icon="share-outline" onPress={() => void shareAsText(h)} />
          </View>
          {msg ? <T size={12} muted style={{ textAlign: "center" }}>{msg}</T> : null}
          <View style={{ gap: 8, alignItems: "center", marginTop: 8 }}>
            <Button title="อ่านบทเต็ม" variant="text" onPress={() => router.push(`/hadith/${h.id}`)} />
            <Button title="ต่อด้วย Reels วันนี้" icon="play-circle-outline" variant="primary" onPress={() => router.replace("/reels")} />
          </View>
        </>)}
      </ScrollView>
    </Screen>
  );
}
