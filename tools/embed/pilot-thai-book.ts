// วัดผล: หะดีษในหนังสือไทยของเจ้าของ ตรงกับคำแปลไทยของ HadeethEnc (รู้เลขแน่) กี่บท — และจับคู่ถูกแค่ไหน (ตรวจด้วยชื่อคัมภีร์ที่อ้างอิง)
import { pipeline } from "@huggingface/transformers";
import { Database } from "bun:sqlite";
import { readFileSync } from "node:fs";

const ROOT = new URL("../../", import.meta.url).pathname;
const units: any[] = JSON.parse(readFileSync(ROOT + "RAGDATA/hadith-dataset/thai-books/units.json", "utf8"));
const db = new Database(ROOT + "data/master.sqlite", { readonly: true });
const he = db.query(`select t.hadith_id id, t.text, t.attribution_text attr, h.collection, h.hadith_no no from translations t join hadiths h on h.id=t.hadith_id where t.lang='th' and t.is_primary=1`).all() as any[];
const BOOKS: Array<[RegExp, string]> = [[/บุคอรี/, "bukhari"], [/มุสลิม/, "muslim"], [/ดาวูด/, "abudawud"], [/ติรมี|ติรมิ/, "tirmidhi"], [/นะสาอี|นะซาอี/, "nasai"], [/มาญะ/, "ibnmajah"], [/อะห์มัด|อะหมัด/, "ahmad"]];
const booksOf = (s: string) => BOOKS.filter(([re]) => re.test(s)).map(([, k]) => k);

const embed = await pipeline("feature-extraction", "Xenova/multilingual-e5-base", { dtype: "q8" });
const enc = async (texts: string[]) => { const out: Float32Array[] = []; for (let i = 0; i < texts.length; i += 32) { const t = await embed(texts.slice(i, i + 32), { pooling: "mean", normalize: true }); const d = t.dims[1]!; for (let j = 0; j < t.dims[0]!; j++) out.push((t.data as Float32Array).slice(j * d, (j + 1) * d)); process.stdout.write(`\r${Math.min(i + 32, texts.length)}/${texts.length}`); } console.log(); return out; };
const clip = (s: string) => "passage: " + s.replace(/\s+/g, " ").slice(0, 450);
console.log("embed HadeethEnc ไทย", he.length); const hv = await enc(he.map((h) => clip(h.text)));
console.log("embed หนังสือไทย", units.length); const uv = await enc(units.map((u) => clip(u.text)));
const dot = (a: Float32Array, b: Float32Array) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]! * b[i]!; return s; };

const res = units.map((u, i) => { let best = -1, bi = -1; for (let j = 0; j < hv.length; j++) { const s = dot(uv[i]!, hv[j]!); if (s > best) { best = s; bi = j; } } return { i, s: best, j: bi }; });
const agree = (r: { i: number; j: number }) => { const a = units[r.i].books as string[], b = booksOf(he[r.j].attr ?? ""); return a.length && b.length ? b.some((x) => a.includes(x)) : null; };
console.log("\nเกณฑ์ความคล้าย → จำนวนหน่วยที่เกิน | % ที่ชื่อคัมภีร์สอดคล้อง (ตัวแทนความถูกต้อง)");
for (const t of [0.95, 0.92, 0.9, 0.88, 0.85, 0.82]) {
  const sel = res.filter((r) => r.s >= t), ag = sel.map(agree).filter((x) => x !== null) as boolean[];
  console.log(`  ≥${t.toFixed(2)}: ${String(sel.length).padStart(5)} หน่วย (${(100 * sel.length / units.length).toFixed(1)}%) | สอดคล้อง ${ag.length ? (100 * ag.filter(Boolean).length / ag.length).toFixed(1) : "-"}% (ตรวจได้ ${ag.length})`);
}
const show = (lo: number, hi: number, n: number) => { console.log(`\n--- ตัวอย่างคะแนน ${lo}-${hi} ---`); for (const r of res.filter((r) => r.s >= lo && r.s < hi).slice(0, n)) console.log(`s=${r.s.toFixed(3)} | หนังสือ: ${units[r.i].text.slice(0, 90)}\n         | HadeethEnc ${he[r.j].collection} ${he[r.j].no ?? "-"}: ${he[r.j].text.slice(0, 90)}`); };
show(0.9, 1.1, 3); show(0.85, 0.88, 3); show(0.8, 0.83, 3);
