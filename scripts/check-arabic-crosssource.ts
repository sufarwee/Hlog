// ตรวจความถูกต้องข้อความอาหรับ: สุ่มบทจาก master.sqlite แล้วหาบทที่ตรงที่สุดใน Open-Hadith-Data (แหล่งอิสระ)
// รายงานอย่างเดียว ไม่แก้ข้อมูล · รัน: bun scripts/check-arabic-crosssource.ts
import { readFileSync, writeFileSync } from "node:fs";
import { arabicWords, shingles } from "@hlog/core";
import { openMaster } from "./lib/master";

const OHD = new URL("../RAGDATA/hadith-dataset/open-hadith-data/", import.meta.url).pathname;
const FILES: Record<string, string> = { bukhari: "sahih_al-bukhari", muslim: "sahih_muslim", abudawud: "sunan_abu-dawud", tirmidhi: "sunan_al-tirmidhi", nasai: "sunan_al-nasai", ibnmajah: "sunan_ibn-maja" };
const parseCsv = (s: string) => [...s.matchAll(/"(\d+)","((?:[^"]|"")*)"/g)].map((m) => m[2]!.replace(/""/g, '"'));
const db = openMaster();
const out = ["# ตรวจข้อความอาหรับข้ามแหล่ง (fawazahmed0 ↔ Open-Hadith-Data)", ""];
let rng = 42; const rand = () => (rng = (rng * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;

for (const [coll, f] of Object.entries(FILES)) {
  const texts = parseCsv(readFileSync(`${OHD}${f}_plain.csv`, "utf8"));
  const index = new Map<string, number[]>();
  texts.forEach((t, i) => { for (const s of shingles(arabicWords(t), 4)) { const a = index.get(s); a ? a.push(i) : index.set(s, [i]); } });
  const rows = db.query("select hadith_no, text_ar from hadiths where collection = ?").all(coll) as any[];
  const sample = rows.filter(() => rand() < 300 / rows.length);
  const buckets = { "≥0.9": 0, "0.7-0.9": 0, "0.4-0.7": 0, "<0.4": 0 }; const low: string[] = [];
  for (const r of sample) {
    const sh = shingles(arabicWords(r.text_ar), 4); if (!sh.size) continue;
    const hits = new Map<number, number>();
    for (const s of sh) for (const i of index.get(s) ?? []) hits.set(i, (hits.get(i) ?? 0) + 1);
    const best = Math.max(0, ...hits.values()) / sh.size;
    const k = best >= 0.9 ? "≥0.9" : best >= 0.7 ? "0.7-0.9" : best >= 0.4 ? "0.4-0.7" : "<0.4";
    buckets[k]++; if (best < 0.4 && low.length < 5) low.push(r.hadith_no);
  }
  const n = sample.length;
  out.push(`- **${coll}** สุ่ม ${n} บท: ` + Object.entries(buckets).map(([k, v]) => `${k} ${v} (${Math.round(100 * v / n)}%)`).join(" · ") + (low.length ? ` · ตัวอย่างต่ำ: ${low.join(", ")}` : ""));
}
out.push("", "อ่านผล: ≥0.9 = ข้อความเกือบตรงกันทุกคำ · ต่ำ = ต่างแหล่งตัด/รวมบทต่างกัน หรือข้อความเพี้ยน (ต้องดูด้วยตา)");
writeFileSync(new URL("../data/check-arabic-crosssource.md", import.meta.url).pathname, out.join("\n"));
console.log(out.join("\n"));
