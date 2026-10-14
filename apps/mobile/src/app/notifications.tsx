// ตั้งค่าแจ้งเตือน: 1-5 ครั้ง/วัน เวลาเอง หรือกดให้แนะนำตามเวลาละหมาด 5 เวลา (docs/design/notifications.md)
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Platform, ScrollView, Switch, View } from "react-native";
import { useRouter } from "expo-router";
import { DEFAULT_PRAYER_SLOTS, MAX_SLOTS, dayPart, normalizeSlots, notifyCopy, parseTime, prayerTimesLocal, slotsFromPrayerTimes, type Slot } from "@hlog/core";
import { Button, Card, Screen, T, HeaderBar } from "@/components/ui";
import { useUserData } from "@/data/UserDataProvider";
import { useApp } from "@/state/app";
import { useTheme } from "@/theme/ThemeProvider";
import { kvGet, kvSet } from "@/lib/kv";
import { ensureNotificationPermission, notificationsSupported, scheduleSlots, sendTest, cancelAll } from "@/lib/notifications";
import { requestCoarseCoords } from "@/lib/location";

const LABEL: Record<string, string> = { fajr: "ซุบฮิ", dhuhr: "ซุฮรี", asr: "อัสรี", maghrib: "มัฆริบ", isha: "อิชา", custom: "เวลาของฉัน" };
const PART: Record<string, string> = { morning: "เช้า", noon: "เที่ยง", afternoon: "บ่าย", evening: "เย็น", night: "ค่ำ/ก่อนนอน" };
const pad = (n: number) => String(n).padStart(2, "0");
const shift = (t: string, mins: number) => { const p = parseTime(t)!; const x = (p.h * 60 + p.m + mins + 1440) % 1440; return `${pad(Math.floor(x / 60))}:${pad(x % 60)}`; };

export default function NotificationsScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const ud = useUserData();
  const { region } = useApp();
  const [enabled, setEnabled] = useState(false);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { void ud.getSlots().then(setSlots); void kvGet("notifyEnabled", false).then(setEnabled); }, [ud]);

  const apply = useCallback(async (next: readonly Slot[], on: boolean) => {
    const saved = await ud.saveSlots(next); setSlots(saved);
    if (on) { const n = await scheduleSlots(saved); setMsg(n ? `ตั้งแจ้งเตือนแล้ว ${n} ครั้งต่อวัน` : null); } else await cancelAll();
  }, [ud]);

  async function toggle(on: boolean) {
    if (on) {
      if (!notificationsSupported) { setMsg("ตั้งแจ้งเตือนได้บนแอปมือถือเท่านั้น (หน้านี้เป็นตัวอย่างบนเว็บ)"); return; }
      if (!(await ensureNotificationPermission())) { Alert.alert("ยังไม่ได้รับอนุญาต", "เปิดสิทธิ์แจ้งเตือนของ Hlog ในการตั้งค่าเครื่อง แล้วลองใหม่"); return; }
      const base = slots.length ? slots : normalizeSlots([{ slotNo: 1, timeLocal: "07:30", label: "custom", enabled: true }, { slotNo: 2, timeLocal: "20:30", label: "custom", enabled: true }]);
      setEnabled(true); await kvSet("notifyEnabled", true); await apply(base, true);
    } else { setEnabled(false); await kvSet("notifyEnabled", false); await cancelAll(); setMsg("ปิดแจ้งเตือนแล้ว"); }
  }

  async function suggestPrayer() {
    setBusy(true); setMsg(null);
    const c = await requestCoarseCoords();
    if (!c) { setBusy(false); setMsg("ไม่ได้ตำแหน่ง — ใช้เวลามาตรฐานแทน (ปรับเองได้)"); await apply(DEFAULT_PRAYER_SLOTS, enabled); return; }
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const t = prayerTimesLocal(c.lat, c.lng, new Date(), tz, region);
    await apply(slotsFromPrayerTimes(t, 10), enabled);
    setBusy(false); setMsg("เติมเวลาตามละหมาด 5 เวลา (หลังละหมาด 10 นาที) ปรับได้ตามต้องการ · เวลาละหมาดเปลี่ยนไปเล็กน้อยทุกวัน กดปุ่มนี้อีกครั้งเมื่อห่างจากวันที่ตั้งหลายสัปดาห์");
  }

  const edit = (idx: number, patch: Partial<Slot>) => void apply(slots.map((s, k) => (k === idx ? { ...s, ...patch, label: patch.timeLocal ? "custom" : (patch.label ?? s.label) } : s)), enabled);

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48, gap: 14 }}>
        <HeaderBar title="แจ้งเตือน" />
        <Card style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <View style={{ flex: 1 }}><T weight="700">เตือนให้อ่านหะดีษ</T><T size={14} muted>วันละ 1-5 ครั้ง ตามเวลาที่คุณเลือก</T></View>
          <Switch value={enabled} onValueChange={(v) => void toggle(v)} trackColor={{ true: theme.accent, false: theme.line }} />
        </Card>
        {Platform.OS === "web" && <T size={14} style={{ color: theme.warn }}>หน้านี้บนเว็บเป็นตัวอย่าง — แจ้งเตือนจริงทำงานบนแอปมือถือ</T>}

        <Button title={busy ? "กำลังหาตำแหน่ง…" : "แนะนำตามเวลาละหมาด 5 เวลา"} variant="primary" disabled={busy} onPress={() => void suggestPrayer()} />
        <T size={13} muted>ใช้ตำแหน่งโดยประมาณในเครื่อง เพื่อคำนวณเวลาเท่านั้น ไม่เก็บ ไม่ส่งไปที่ใด</T>

        {slots.map((s, idx) => {
          const c = notifyCopy(s.timeLocal, "th", s.slotNo);
          return (
            <Card key={s.slotNo} style={{ gap: 8, opacity: s.enabled ? 1 : 0.55 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <T size={13} muted weight="700">{LABEL[s.label]} · ช่วง{PART[dayPart(s.timeLocal)]}</T>
                <Switch value={s.enabled} onValueChange={(v) => edit(idx, { enabled: v })} trackColor={{ true: theme.accent, false: theme.line }} />
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Button title="−1 ชม." variant="text" onPress={() => edit(idx, { timeLocal: shift(s.timeLocal, -60) })} />
                <Button title="−5" variant="text" onPress={() => edit(idx, { timeLocal: shift(s.timeLocal, -5) })} />
                <T size={34} weight="800" style={{ minWidth: 100, textAlign: "center" }}>{s.timeLocal}</T>
                <Button title="+5" variant="text" onPress={() => edit(idx, { timeLocal: shift(s.timeLocal, 5) })} />
                <Button title="+1 ชม." variant="text" onPress={() => edit(idx, { timeLocal: shift(s.timeLocal, 60) })} />
              </View>
              <T size={14} muted>ข้อความ: {c.title} — {c.body}</T>
              <View style={{ flexDirection: "row", gap: 8 }}>
                {enabled && <Button title="ทดสอบ (5 วินาที)" variant="text" onPress={() => void sendTest(s)} />}
                <Button title="ลบเวลานี้" variant="text" onPress={() => void apply(slots.filter((_, k) => k !== idx), enabled)} />
              </View>
            </Card>
          );
        })}
        {slots.length < MAX_SLOTS && <Button title="+ เพิ่มเวลา" variant="secondary" onPress={() => void apply([...slots, { slotNo: slots.length + 1, timeLocal: "12:00", label: "custom", enabled: true }], enabled)} />}
        {msg && <T size={14} style={{ color: theme.accent }}>{msg}</T>}
      </ScrollView>
    </Screen>
  );
}
