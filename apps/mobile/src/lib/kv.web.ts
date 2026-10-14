// เวอร์ชันเว็บของ kv.ts — expo-sqlite บนเว็บยังไม่พร้อม (wasm) ใช้ localStorage แทน · Metro เลือกไฟล์นี้เองเฉพาะ platform web
export async function kvGet<T>(key: string, fallback: T): Promise<T> {
  try { const raw = globalThis.localStorage?.getItem("hlog:" + key); return raw == null ? fallback : (JSON.parse(raw) as T); }
  catch { return fallback; }
}
export async function kvSet(key: string, value: unknown): Promise<void> {
  try { globalThis.localStorage?.setItem("hlog:" + key, JSON.stringify(value)); } catch { /* ignore */ }
}
