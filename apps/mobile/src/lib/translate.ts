// แปลคำ/วลีเพื่อการเรียนรู้ผ่านตัวกลางของเรา (GET /tr, D-034) — ติดป้าย "แปลโดยเครื่อง" เสมอ · ไม่ใช้แทนคำแปลหะดีษ
import { API_URL } from "@/lib/config";
import { kvGet, kvSet } from "@/lib/kv";

export interface Tr { text: string; provider: "microsoft" | "mymemory"; quality: "good" | "low"; translit?: string }
const mem = new Map<string, Tr>();
let loaded = false;
const KEY = "trcache:v1", MAX = 300;

async function load() {
  if (loaded) return; loaded = true;
  const saved = await kvGet<Record<string, Tr>>(KEY, {});
  for (const [k, v] of Object.entries(saved)) mem.set(k, v);
}
const k = (q: string, from: string, to: string) => `${from}>${to}:${q.toLowerCase()}`;

/** null = ออฟไลน์/เรียกไม่ได้ (UI ต้องบอกผู้ใช้ ไม่เงียบ) */
export async function translate(q: string, from: string, to: string): Promise<Tr | null> {
  await load();
  const key = k(q, from, to), hit = mem.get(key);
  if (hit && hit.quality === "good") return hit;
  try {
    const r = await fetch(`${API_URL}/tr?${new URLSearchParams({ q, from, to })}`);
    if (!r.ok) return null;
    const out = (await r.json()) as Tr;
    if (out.quality === "good") {                       // เก็บในเครื่องเฉพาะผลคุณภาพดี (ใช้ซ้ำออฟไลน์ได้)
      mem.set(key, out);
      if (mem.size > MAX) mem.delete(mem.keys().next().value as string);
      void kvSet(KEY, Object.fromEntries(mem));
    }
    return out;
  } catch { return null; }
}
