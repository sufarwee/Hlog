// จัดอันดับหะดีษตามอารมณ์ × เจตนา ด้วย "โมเดลความหมาย" (multilingual-e5-small, รันในเครื่องตอน build ข้อมูล — ไม่อยู่ในแอป)
// AI ใช้ "เลือกและจัดอันดับ" เท่านั้น ไม่ได้เขียน/แก้เนื้อหาหะดีษหรือคำอธิบาย (D-017) · ผลลงตาราง mood_picks
// รัน (จากโฟลเดอร์ tools/embed): bun rank-moods.ts   ·  ครั้งแรกโหลดโมเดล ~120 MB เก็บ cache ไว้
import { pipeline } from "@huggingface/transformers";
import { Database } from "bun:sqlite";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";

const ROOT = new URL("../../", import.meta.url).pathname;
const MASTER = ROOT + "data/master.sqlite";
const CACHE = ROOT + "data/cache/"; mkdirSync(CACHE, { recursive: true });
const TOP = 60;
const MODEL = process.env.MODEL ?? "Xenova/multilingual-e5-base";
const EVAL = process.env.EVAL === "1";
const DIM = MODEL.includes("base") ? 768 : MODEL.includes("large") ? 1024 : 384;

const db = new Database(MASTER);
const seed = JSON.parse(readFileSync(ROOT + "data/seed/moods.json", "utf8"));
const rows = db.query(`select h.id, en.title t, coalesce(e.hints,'[]') hints, substr(en.text,1,500) body
  from hadiths h join translations en on en.hadith_id=h.id and en.lang='en' and en.is_primary=1
  left join explanations e on e.hadith_id=h.id and e.lang='en'
  where coalesce(h.grade,'unknown') not in ('daif','mawdu')`).all() as any[];
const clean = (s: string) => s.replace(/\(may Allah[^)]*\)|may Allah[^.,;:]*(upon him|with him|with them|with both of them)/gi, " ").replace(/\s+/g, " ").trim();
const docText = (r: any) => { let h: string[] = []; try { h = JSON.parse(r.hints); } catch {} return "passage: " + clean(`${r.t ?? ""}. ${h.slice(0, 2).join(" ")}`).slice(0, 600); };
const ids = rows.map((r) => r.id as number);

console.log("โหลดโมเดล…");
const embed = await pipeline("feature-extraction", MODEL, { dtype: "q8" });
const encode = async (texts: string[]): Promise<Float32Array[]> => {
  const out: Float32Array[] = [];
  for (let i = 0; i < texts.length; i += 32) {
    const t = await embed(texts.slice(i, i + 32), { pooling: "mean", normalize: true });
    const d = t.dims[1]!; for (let j = 0; j < t.dims[0]!; j++) out.push((t.data as Float32Array).slice(j * d, (j + 1) * d));
    process.stdout.write(`\r  ${Math.min(i + 32, texts.length)}/${texts.length}`);
  }
  console.log(); return out;
};

// ---- embeddings ของหะดีษ (cache ตามเนื้อหา) ----
const key = new Bun.CryptoHasher("sha256").update(rows.map(docText).join("\n")).digest("hex").slice(0, 16);
const cacheFile = `${CACHE}hadith-${MODEL.split('/')[1]}-${key}.bin`;
let vecs: Float32Array[];
if (existsSync(cacheFile)) { const b = new Float32Array(readFileSync(cacheFile).buffer.slice(0)); vecs = rows.map((_, i) => b.slice(i * DIM, (i + 1) * DIM)); console.log("ใช้ cache embeddings", rows.length); }
else { console.log("สร้าง embeddings", rows.length, "บท…"); vecs = await encode(rows.map(docText)); const all = new Float32Array(rows.length * DIM); vecs.forEach((v, i) => all.set(v, i * DIM)); writeFileSync(cacheFile, Buffer.from(all.buffer)); }

const dot = (a: Float32Array, b: Float32Array) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]! * b[i]!; return s; };
const zscore = (xs: number[]) => { const m = xs.reduce((a, b) => a + b, 0) / xs.length; const sd = Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length) || 1; return xs.map((x) => (x - m) / sd); };
const simTo = (q: Float32Array) => zscore(vecs.map((v) => dot(v, q)));
const centroid = (vs: Float32Array[]) => { const c = new Float32Array(DIM); for (const v of vs) for (let i = 0; i < DIM; i++) c[i]! += v[i]!; const n = Math.sqrt(dot(c, c)) || 1; return c.map((x) => x / n); };

// ตัวลดคะแนน: บทที่เน้น "โทษ/นรก/บาปใหญ่/ข้อห้าม/ข้อกฎหมาย" ไม่เหมาะกับคนที่กำลังเปราะบาง
const PEN = await encode(["query: punishment in the Hellfire, torment, and severe warning", "query: major sins, curse, and what is forbidden", "query: detailed legal rulings on purification, prayer rows and trade", "query: warning to hypocrites and those who disobey"]);
const penZ = (() => { const per = PEN.map(simTo); return rows.map((_, i) => Math.max(...per.map((z) => z[i]!))); })();
const FRAGILE = new Set(["sad", "lonely", "anxious", "discouraged", "guilty", "empty", "struggling", "lost", "angry"]);

// ติ๊กของเจ้าของใน data/review/moods.md
const approved = new Map<string, Set<number>>();
if (existsSync(ROOT + "data/review/moods.md")) { let cur = ""; for (const l of readFileSync(ROOT + "data/review/moods.md", "utf8").split("\n")) { const h = l.match(/^## .*\((\w+)\)/); if (h) cur = h[1]!; const c = l.match(/^- \[[xX]\] (\d+)/); if (c) (approved.get(cur) ?? approved.set(cur, new Set()).get(cur)!).add(Number(c[1])); } }

const NEVER = new Set<number>(seed.never_serve?.ids ?? []);
db.exec("delete from mood_picks");
const ins = db.query("insert or replace into mood_picks (mood_id,intent,intent_no,intent_label_th,hadith_id,rank,score,source) values (?,?,?,?,?,?,?,?)");
const moodId = new Map((db.query("select id, slug from moods").all() as any[]).map((m) => [m.slug, m.id as number]));
const titleOf = new Map(rows.map((r) => [r.id as number, clean(r.t ?? "")]));
const hasTh = new Set((db.query("select hadith_id h from translations where lang='th'").all() as any[]).map((r) => r.h as number));
const evalRows: Array<{ k: string; recall30: number; medianPct: number }> = [];
const report: string[] = ["# ผลจัดอันดับหะดีษตามอารมณ์ × เจตนา (โมเดลความหมาย)", "", "★ = มีไทย · 🧑‍🏫 เจ้าของติ๊ก · 🤖 Claude คัด/ตรวจแล้ว (ส่งให้ผู้ใช้) · ❔ โมเดลหามา ยังไม่ผ่านการตรวจ (ไม่ส่งให้ผู้ใช้) · pen = ระดับ \"โทษ/ข้อห้าม\" (ยิ่งสูงยิ่งถูกลดคะแนน)", ""];

for (const m of seed.moods) {
  const mid = moodId.get(m.slug); if (!mid) continue;
  report.push(`## ${m.emoji} ${m.th} (${m.slug})`, "");
  for (const it of m.intents) {
    const qz = (await encode(it.queries.map((q: string) => "query: " + q))).map(simTo);
    const qMean = rows.map((_, i) => qz.reduce((s, z) => s + z[i]!, 0) / qz.length);
    const sIdx = (it.seeds as number[]).map((id) => ids.indexOf(id)).filter((i) => i >= 0);
    if (EVAL && sIdx.length) {   // วัดคุณภาพ: ใช้เฉพาะ "คำถามเจตนา" (ไม่ดูบทตัวอย่าง) แล้วดูว่าบทตัวอย่างถูกดึงขึ้นมาอยู่อันดับไหน
      const rank = [...qMean.keys()].sort((a, b) => qMean[b]! - qMean[a]!); const pos = new Map(rank.map((ri, k) => [ri, k]));
      const hits = sIdx.map((i) => pos.get(i)!); evalRows.push({ k: `${m.slug}/${it.id}`, recall30: hits.filter((h) => h < 30).length / hits.length, medianPct: 100 * (1 - hits.sort((a, b) => a - b)[Math.floor(hits.length / 2)]! / rows.length) });
      continue;
    }
    const seedZ = sIdx.length ? simTo(centroid(sIdx.map((i) => vecs[i]!))) : rows.map(() => 0);
    const score = rows.map((_, i) => 0.55 * qMean[i]! + 0.45 * seedZ[i]! - (FRAGILE.has(m.slug) ? 0.8 : 0.3) * Math.max(0, penZ[i]! - 0.2));
    const own = approved.get(m.slug) ?? new Set<number>();
    const vetted = new Set<number>(it.vetted ?? []), seedSet = new Set<number>(it.seeds ?? []);
    const order = rows.map((r, i) => ({ id: r.id as number, s: score[i]! + (own.has(r.id) ? 100 : 0) + (seedSet.has(r.id) ? 1.5 : 0) + (vetted.has(r.id) ? 1.0 : 0), pen: penZ[i]! }))
      .filter((o) => !NEVER.has(o.id))   // map ก่อน filter เสมอ — ดัชนี i ต้องตรงกับ score[i]
      .sort((a, b) => b.s - a.s).slice(0, TOP);
    order.forEach((o, k) => ins.run(mid, it.id, m.intents.indexOf(it) + 1, it.label_th, o.id, k + 1, o.s, own.has(o.id) ? "owner" : seedSet.has(o.id) ? "claude-seed" : vetted.has(o.id) ? "claude-vetted" : "model"));
    report.push(`**${it.label_th}** (${it.id})`);
    for (const o of order.slice(0, 7)) report.push(`- ${hasTh.has(o.id) ? "★" : " "}${own.has(o.id) ? "🧑‍🏫" : seedSet.has(o.id) || vetted.has(o.id) ? "🤖" : "❔"} ${o.id} · ${(titleOf.get(o.id) ?? "").slice(0, 95)} · pen ${o.pen.toFixed(1)}`);
    report.push("");
  }
}
if (EVAL) { const avg = (f: (r: any) => number) => (evalRows.reduce((a, r) => a + f(r), 0) / evalRows.length); console.log(`\n[EVAL ${MODEL}] intent ${evalRows.length} ชุด | recall@30 เฉลี่ย ${(100 * avg((r) => r.recall30)).toFixed(0)}% | อันดับกลางของบทตัวอย่าง อยู่เปอร์เซ็นไทล์ที่ ${avg((r) => r.medianPct).toFixed(1)} (100 = ดีที่สุด)`); process.exit(0); }
writeFileSync(ROOT + "data/mood-ranking.md", report.join("\n"));
console.log(report.slice(0, 40).join("\n"));
