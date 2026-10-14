// แจ้งเตือนในเครื่อง (local) — ไม่มี push server · เขียนตามเอกสาร expo-notifications SDK 57
// ใช้ตัวกำหนดเวลาแบบ DAILY (วนซ้ำทุกวัน) — แม้ผู้ใช้ไม่เปิดแอปหลายวัน ก็ยังเตือนต่อ (แบบกำหนดวันล่วงหน้าจะหยุดเมื่อไม่เปิดแอป) · ข้อแลก: ข้อความของแต่ละเวลาคงที่
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { notifyCopy, type Slot } from "@hlog/core";

const CHANNEL = "hlog-daily";

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export const notificationsSupported = Platform.OS === "ios" || Platform.OS === "android";

export async function ensureNotificationPermission(): Promise<boolean> {
  if (!notificationsSupported) return false;
  if (Platform.OS === "android") {   // Android 13+: ต้องมี channel ก่อนระบบจึงถามสิทธิ์
    await Notifications.setNotificationChannelAsync(CHANNEL, { name: "หะดีษประจำวัน", importance: Notifications.AndroidImportance.DEFAULT });
  }
  const cur = await Notifications.getPermissionsAsync();
  if (cur.status === "granted") return true;
  return (await Notifications.requestPermissionsAsync()).status === "granted";
}

/** ล้างของเดิมทั้งหมดแล้วตั้งใหม่ตามช่องที่เปิดอยู่ — เรียกทุกครั้งที่ผู้ใช้แก้เวลา หรือเปิดแอป (กันเวลาคลาดหลังเปลี่ยนเขตเวลา) */
export async function scheduleSlots(slots: readonly Slot[], lang: "th" | "en" = "th"): Promise<number> {
  if (!notificationsSupported) return 0;
  await Notifications.cancelAllScheduledNotificationsAsync();
  let n = 0;
  for (const s of slots) {
    if (!s.enabled) continue;
    const [h, m] = s.timeLocal.split(":").map(Number) as [number, number];
    const c = notifyCopy(s.timeLocal, lang, s.slotNo);
    await Notifications.scheduleNotificationAsync({
      content: { title: c.title, body: c.body, data: { slot: s.slotNo, open: "read" } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: h, minute: m, ...(Platform.OS === "android" ? { channelId: CHANNEL } : {}) },
    });
    n++;
  }
  return n;
}

export async function cancelAll() { if (notificationsSupported) await Notifications.cancelAllScheduledNotificationsAsync(); }

/** ทดสอบ: ส่งหนึ่งครั้งในอีก 5 วินาที */
export async function sendTest(slot: Slot, lang: "th" | "en" = "th") {
  const c = notifyCopy(slot.timeLocal, lang, 0);
  await Notifications.scheduleNotificationAsync({
    content: { title: c.title, body: c.body, data: { slot: slot.slotNo, open: "read" } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, ...(Platform.OS === "android" ? { channelId: CHANNEL } : {}) },
  });
}

/** แตะแจ้งเตือน → เรียก cb(slotNo) (ใช้เปิดหน้าอ่าน) */
export function onNotificationTap(cb: (slot: number | null) => void) {
  const sub = Notifications.addNotificationResponseReceivedListener((r) => cb((r.notification.request.content.data as any)?.slot ?? null));
  return () => sub.remove();
}
