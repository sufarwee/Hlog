// วัดคุณภาพโมเดลความหมาย: ซ่อนบทตัวอย่างของ Claude แล้วดูว่า "ประโยคอธิบายเจตนา" อย่างเดียวหาบทเหล่านั้นเจอที่อันดับเท่าไร
// ตัวชี้วัด: recall@30 (กี่ % ของบทตัวอย่างอยู่ใน 30 อันดับแรกจาก ~2,400 บท) และ เปอร์เซ็นไทล์เฉลี่ย (100 = อันดับ 1)
// รัน: bun eval.ts Xenova/multilingual-e5-small   |   bun eval.ts Xenova/multilingual-e5-base
import { pipeline } from "@huggingface/transformers";
import { Database } from "bun:sqlite";
import { readFileSync } from "node:fs";
const ROOT = new URL("../../", import.meta.url).pathname;
const MODEL = process.argv[2] ?? "Xenova/multilingual-e5-small";
const db = new Database(ROOT + "data/master.sqlite", { readonly: true });
const seed = JSON.parse(readFileSync(ROOT + "data/seed/moods.json", "utf8"));
const rows = db.query(`select h.id, en.title t, coalesce(e.hints,'[]') hints from hadiths h join translations en on en.hadith_id=h.id and en.lang='en' and en.is_primary=1
  left join explanations e on e.hadith_id=h.id and e.lang='en' where coalesce(h.grade,'unknown') not in ('daif','mawdu')`).all() as any[];
const clean = (s: string) => s.replace(/\(may Allah[^)]*\)|may Allah[^.,;:]*(upon him|with him|with them|with both of them)/gi, " ").replace(/\s+/g, " ").trim();
const doc = (r: any) => { let h: string[] = []; try { h = JSON.parse(r.hints); } catch {} return "passage: " + clean(`${r.t ?? ""}. ${h.slice(0, 2).join(" ")}`).slice(0, 600); };
const embed = await pipeline("feature-extraction", MODEL, { dtype: "q8" });
const enc = async (xs: string[]) => { const o: Float32Array[] = []; for (let i = 0; i < xs.length; i += 32) { const t = await embed(xs.slice(i, i + 32), { pooling: "mean", normalize: true }); const d = t.dims[1]!; for (let j = 0; j < t.dims[0]!; j++) o.push((t.data as Float32Array).slice(j * d, (j + 1) * d)); } return o; };
const t0 = Date.now(); const V = await enc(rows.map(doc)); const secs = (Date.now() - t0) / 1000;
const dot = (a: Float32Array, b: Float32Array) => a.reduce((s, x, i) => s + x * b[i]!, 0);
const z = (xs: number[]) => { const m = xs.reduce((a, b) => a + b) / xs.length, sd = Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length) || 1; return xs.map((x) => (x - m) / sd); };
let hit = 0, tot = 0, pct = 0, n = 0;
for (const m of seed.moods) for (const it of m.intents) {
  const Q = (await enc(it.queries.map((q: string) => "query: " + q))).map((q) => z(V.map((v) => dot(v, q))));
  const score = V.map((_, i) => Q.reduce((s, zz) => s + zz[i]!, 0) / Q.length);
  const order = score.map((s, i) => [s, rows[i].id]).sort((a: any, b: any) => b[0] - a[0]).map((x: any) => x[1]);
  for (const id of it.seeds) { const rk = order.indexOf(id); if (rk < 0) continue; tot++; if (rk < 30) hit++; pct += 100 * (1 - rk / order.length); n++; }
}
console.log(`${MODEL}: recall@30 = ${(100 * hit / tot).toFixed(0)}% (${hit}/${tot}) · เปอร์เซ็นไทล์เฉลี่ย ${(pct / n).toFixed(1)} · เวลา embed ${rows.length} บท ${secs.toFixed(0)} วินาที`);
