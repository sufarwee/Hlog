// ตำแหน่งโดยประมาณ (ความแม่นต่ำ ใช้เฉพาะคำนวณเวลาละหมาด) — เก็บในเครื่อง ไม่ส่งขึ้น server
import * as Location from "expo-location";
import { kvGet, kvSet } from "./kv";

export interface Coords { lat: number; lng: number }
export async function getSavedCoords(): Promise<Coords | null> { return kvGet<Coords | null>("coords", null); }

/** ขอสิทธิ์ตำแหน่งตอนผู้ใช้กดปุ่มเท่านั้น (ไม่ขอตอนเปิดแอป) · ใช้ความแม่นต่ำ ประหยัดแบต · ล้มเหลว = null */
export async function requestCoarseCoords(): Promise<Coords | null> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== "granted") return null;
    const pos = (await Location.getLastKnownPositionAsync()) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }));
    if (!pos) return null;
    const c = { lat: +pos.coords.latitude.toFixed(2), lng: +pos.coords.longitude.toFixed(2) };   // ปัดเหลือ ~1 กม. พอสำหรับเวลาละหมาด
    await kvSet("coords", c); return c;
  } catch { return null; }
}
