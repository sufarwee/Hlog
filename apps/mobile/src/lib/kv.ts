// เก็บค่าตั้งค่าเล็กๆ ในเครื่อง (ไม่ใช่ความลับ) — session/token อยู่ SecureStore ผ่าน better-auth expo client
import Storage from "expo-sqlite/kv-store";

export async function kvGet<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await Storage.getItem(key);
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch { return fallback; }
}
export async function kvSet(key: string, value: unknown): Promise<void> {
  try { await Storage.setItem(key, JSON.stringify(value)); } catch { /* เก็บไม่ได้ = ใช้ค่าในหน่วยความจำต่อไป */ }
}
