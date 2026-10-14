// เว็บไม่รองรับ (เว็บจริงใช้ Astro) — คืนค่าเงียบๆ เพื่อให้พรีวิวหน้าตั้งค่าทำงานได้
import type { Slot } from "@hlog/core";
export const notificationsSupported = false;
export const ensureNotificationPermission = async () => false;
export const scheduleSlots = async (_s: readonly Slot[], _l: "th" | "en" = "th") => 0;
export const cancelAll = async () => {};
export const sendTest = async (_s: Slot, _l: "th" | "en" = "th") => {};
export const onNotificationTap = (_cb: (slot: number | null) => void) => () => {};
