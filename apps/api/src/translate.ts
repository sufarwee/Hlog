// ตัวกลางแปลภาษา/ทับศัพท์สำหรับ "คำศัพท์และวลีเพื่อการเรียนรู้" (D-034) — ห้ามใช้แทนคำแปลหะดีษที่ผ่านการตรวจ
// ตัวหลัก: Microsoft Translator (ทางการ, โควตาฟรี 2M ตัวอักษร/เดือน) ผ่าน key ที่ฝั่งเซิร์ฟเวอร์ (ไม่อยู่ในแอป) · ตัวสำรองเฉพาะทดสอบ: MyMemory (คุณภาพต่ำสำหรับคำเดี่ยว — ติดป้ายเตือนเสมอ)
// แคช 30 วันด้วย Cache API (คำซ้ำไม่นับโควตา) · จำกัดความยาว/ภาษา/อัตราเรียก
import { Hono } from "hono";
import { cors } from "hono/cors";
import type { Env } from "./platform/cloudflare";

const LANGS = new Set(["en", "ar", "th", "vi", "zh", "ja", "km", "my", "ms", "id", "lo"]);
const MS_CODE: Record<string, string> = { zh: "zh-Hans", lo: "lo", my: "my", km: "km" };
const MAX_CHARS = 400;
const hits = new Map<string, { n: number; t: number }>();   // อัตราเรียกต่อ IP (ต่อ isolate — กันใช้ผิดเบื้องต้น)

export interface TrResult { text: string; provider: "microsoft" | "mymemory"; quality: "good" | "low"; translit?: string }

async function microsoft(env: Env, q: string, from: string, to: string): Promise<TrResult> {
  const h = { "Ocp-Apim-Subscription-Key": env.MS_TRANSLATOR_KEY!, "Ocp-Apim-Subscription-Region": env.MS_TRANSLATOR_REGION ?? "global", "content-type": "application/json" };
  const base = "https://api.cognitive.microsofttranslator.com";
  const r = await fetch(`${base}/translate?api-version=3.0&from=${MS_CODE[from] ?? from}&to=${MS_CODE[to] ?? to}`, { method: "POST", headers: h, body: JSON.stringify([{ Text: q }]) });
  if (!r.ok) throw new Error("ms " + r.status);
  const text = ((await r.json()) as any)[0]?.translations?.[0]?.text as string;
  let translit: string | undefined;
  if (from === "ar") {      // คำอ่านตัวอักษรละติน (romanization) ของข้อความอาหรับ
    const t = await fetch(`${base}/transliterate?api-version=3.0&language=ar&fromScript=Arab&toScript=Latn`, { method: "POST", headers: h, body: JSON.stringify([{ Text: q }]) });
    if (t.ok) translit = ((await t.json()) as any)[0]?.text;
  }
  return { text, provider: "microsoft", quality: "good", translit };
}

async function myMemory(q: string, from: string, to: string): Promise<TrResult> {
  const r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(q)}&langpair=${from}|${to}`);
  if (!r.ok) throw new Error("mm " + r.status);
  const d = (await r.json()) as any;
  return { text: String(d.responseData?.translatedText ?? ""), provider: "mymemory", quality: "low" };
}

export const tr = new Hono<{ Bindings: Env }>();
tr.use("*", cors({ origin: "*", allowMethods: ["GET", "OPTIONS"] }));
tr.get("/", async (c) => {
  const q = (c.req.query("q") ?? "").trim(), from = c.req.query("from") ?? "", to = c.req.query("to") ?? "";
  if (!q || q.length > MAX_CHARS) return c.json({ error: "bad_text" }, 400);
  if (!LANGS.has(from) || !LANGS.has(to) || from === to) return c.json({ error: "bad_lang" }, 400);
  const ip = c.req.header("cf-connecting-ip") ?? "local", now = Date.now(), rec = hits.get(ip);
  if (rec && now - rec.t < 60_000) { if (++rec.n > 60) return c.json({ error: "rate_limited" }, 429); } else hits.set(ip, { n: 1, t: now });

  const cache = (globalThis as any).caches?.default as Cache | undefined;
  const key = new Request(`https://cache.hlog.invalid/tr?${new URLSearchParams({ q, from, to })}`);
  const hit = await cache?.match(key); if (hit) return new Response(hit.body, { headers: { "content-type": "application/json", "x-cache": "hit", "access-control-allow-origin": "*" } });

  try {
    const out = c.env.MS_TRANSLATOR_KEY ? await microsoft(c.env, q, from, to) : await myMemory(q, from, to);
    if (!out.text) return c.json({ error: "empty" }, 502);
    const res = new Response(JSON.stringify(out), { headers: { "content-type": "application/json", "cache-control": "public, max-age=2592000", "access-control-allow-origin": "*" } });
    if (cache && out.quality === "good") c.executionCtx?.waitUntil(cache.put(key, res.clone()));   // แคชเฉพาะผลคุณภาพดี
    return res;
  } catch { return c.json({ error: "upstream" }, 502); }
});
