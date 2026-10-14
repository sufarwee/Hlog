// นำเข้า HadeethEnc → master.sqlite: จับคู่ตัวบทอาหรับกับ 6 เล่มเพื่อได้เลขหะดีษ แล้วแนบคำแปล/คำอธิบาย/หมวด
// ต้องรัน import-six-books.ts ก่อน · ห้ามแก้ข้อความต้นทาง (Terms ข้อ 1) · รัน: bun scripts/import-hadeethenc.ts
import { readFileSync, writeFileSync } from "node:fs";
import { arabicWords, normalizeArabic, normalizeGrade, quotedMatn, shingles, hadithId, type CollectionId } from "@hlog/core";
import { openMaster } from "./lib/master";

const DIR = new URL("../RAGDATA/hadith-dataset/hadeethenc/", import.meta.url).pathname;
const LANGS = ["en", "th", "vi", "zh", "km", "my", "ja", "ms", "id"] as const;
const MIN_SCORE = 0.6;   // สัดส่วนวลี 4 คำของตัวบทที่ต้องพบในบทของคัมภีร์

const db = openMaster();
db.exec(`delete from hadith_links; delete from explanations; delete from translations; delete from hadith_topics where topic_id in (select id from topics where source_id='hadeethenc');
         delete from topics where source_id='hadeethenc'; delete from hadith_grades where source_id='hadeethenc'; delete from hadiths where collection='hadeethenc'; delete from sources where id='hadeethenc';`);
const info = readFileSync(DIR + "FETCH_INFO.md", "utf8");
const fetchedAt = (JSON.parse(readFileSync(DIR + "hadeeths-ar.json", "utf8")).fetchedAt as string);
db.query(`insert into sources (id,name,url,license,attribution,version,approved_by,fetched_at) values (?,?,?,?,?,?,?,?)`).run(
  "hadeethenc", "HadeethEnc.com — Encyclopedia of Translated Prophetic Hadiths", "https://hadeethenc.com",
  "HadeethEnc Terms (7 ข้อ: ห้ามแก้ไข, อ้างแหล่ง, เก็บเวอร์ชัน, อัปเดต, แจ้งข้อสังเกต, ห้ามโฆษณาไม่เหมาะสม)",
  "Translations & explanations: HadeethEnc.com", `api-v1 snapshot ${fetchedAt}`, "owner 2026-10-14 (IslamHouse/HadeethEnc trusted)", Date.parse(fetchedAt));

// ---- หมวดหมู่ (ใช้ id ของ HadeethEnc · ชื่อ 3 ภาษา) ----
const cats: Record<string, any[]> = Object.fromEntries(["ar", "en", "th"].map((l) => [l, JSON.parse(readFileSync(`${DIR}categories-${l}.json`, "utf8"))]));
const nameOf = (l: string) => new Map(cats[l]!.map((c) => [String(c.id), c.title as string]));
const [nAr, nEn, nTh] = [nameOf("ar"), nameOf("en"), nameOf("th")];
const insT = db.query(`insert into topics (id,slug,parent_id,name_en,name_th,name_ar,is_universal,source_id,sort) values (?,?,?,?,?,?,?,?,?)`);
const parent = new Map(cats.ar!.map((c) => [String(c.id), c.parent_id ? String(c.parent_id) : null]));
const rootOf = (id: string): string => { let cur = id; for (let i = 0; i < 20 && parent.get(cur); i++) cur = parent.get(cur)!; return cur; };
const VIRTUES_ROOT = "5";   // "คุณธรรมและมารยาท" — เสนอเป็น universal (ข้อคิดสากลสำหรับคนต่างศาสนิก) ❓ เจ้าของตรวจ
for (const c of cats.ar!) {
  const id = String(c.id);
  insT.run(Number(id), `he-${id}`, parent.get(id) ? Number(parent.get(id)) : null, nEn.get(id) ?? nAr.get(id)!, nTh.get(id) ?? null, nAr.get(id)!,
    rootOf(id) === VIRTUES_ROOT ? 1 : 0, "hadeethenc", Number(id));
}

// ---- ดัชนีวลี 4 คำของ 6 เล่ม (สร้างเฉพาะคัมภีร์ที่ต้องใช้) ----
const indexCache = new Map<CollectionId, Map<string, number[]>>();
function indexOf(coll: CollectionId) {
  let idx = indexCache.get(coll);
  if (idx) return idx;
  idx = new Map();
  for (const r of db.query("select id, text_ar_plain from hadiths where collection=?").all(coll) as any[])
    for (const s of shingles(r.text_ar_plain.split(" "), 4)) { const a = idx.get(s); a ? a.push(r.id) : idx.set(s, [r.id]); }
  indexCache.set(coll, idx); return idx;
}
const ATTR: Array<[RegExp, CollectionId]> = [
  [/متفق عليه/, "bukhari"], [/متفق عليه/, "muslim"], [/البخاري/, "bukhari"], [/مسلم/, "muslim"], [/أبو داود/, "abudawud"],
  [/الترمذي/, "tirmidhi"], [/النسائي/, "nasai"], [/ابن ماجه/, "ibnmajah"],
];
const candidatesFor = (attr: string) => [...new Set(ATTR.filter(([re]) => re.test(attr)).map(([, c]) => c))];

function match(textAr: string, attr: string) {
  const matn = quotedMatn(textAr) ?? textAr;
  const sh = shingles(arabicWords(matn), 4);
  const out: Array<{ id: number; coll: CollectionId; score: number }> = [];
  if (sh.size === 0) return out;
  for (const coll of candidatesFor(attr)) {
    const idx = indexOf(coll); const hits = new Map<number, number>();
    for (const s of sh) for (const id of idx.get(s) ?? []) hits.set(id, (hits.get(id) ?? 0) + 1);
    let best = 0, bestId = 0;
    for (const [id, n] of hits) if (n > best) { best = n; bestId = id; }
    if (bestId && best / sh.size >= MIN_SCORE) out.push({ id: bestId, coll, score: best / sh.size });
  }
  return out;   // เรียงตามลำดับ ATTR (bukhari ก่อน muslim) → ตัวแรก = บทหลักที่ใช้แสดง
}

// ---- นำเข้า ----
const ar = JSON.parse(readFileSync(DIR + "hadeeths-ar.json", "utf8")).items as any[];
const insH = db.query(`insert into hadiths (id,collection,hadith_no,ref_label,text_ar,text_ar_plain,matn_ar,grade,source_id,word_count,is_short) values (?,?,?,?,?,?,?,?,?,?,?)`);
const insLink = db.query(`insert into hadith_links (hadith_id,source_ref,matched_hadith_id,score,method) values (?,?,?,?,?)`);
const insG = db.query(`insert or replace into hadith_grades (hadith_id,grader,grade,grade_norm,source_id) values (?,?,?,?,?)`);
const insTr = db.query(`insert into translations (hadith_id,lang,title,text,source_type,source_id,source_ref,attribution_text,grade_text,status,disclaimer_level,is_primary)
  values (?,?,?,?,'api','hadeethenc',?,?,?,'source_approved','soft',?)`);
const insEx = db.query(`insert into explanations (hadith_id,lang,text,hints,scholar,work,ref_page,source_type,source_id,status) values (?,?,?,?,?,?,?,'scholar_site','hadeethenc','source_approved')`);
const insHT = db.query(`insert or ignore into hadith_topics (hadith_id,topic_id,weight) values (?,?,1)`);
const setMatn = db.query(`update hadiths set matn_ar = coalesce(matn_ar, ?) where id = ?`);

const target = new Map<string, number>();   // heId → hadith id ที่ใช้แสดง
const stats = { matched: 0, multi: 0, unmatchedOutside6: 0, unmatchedInside6: 0, nonPrimary: 0 };
const unmatchedSample: string[] = [];
const EXPL_SCHOLAR = "คณะผู้จัดทำ HadeethEnc.com";
const WORK = "Encyclopedia of Translated Prophetic Hadiths";

// ผ่านที่ 1: จับคู่ทุกรายการ แล้วเลือก "รายการหลัก" ต่อหะดีษ 1 รายการ (คะแนนจับคู่สูงสุด, เท่ากันเอา id ต่ำสุด)
// HadeethEnc อาจมีหลายรายการที่ตรงกับหะดีษเดียวกันใน 6 เล่ม → เก็บคำแปลทุกรายการ แต่ is_primary=1 เฉพาะรายการหลัก และนำคำอธิบายเฉพาะรายการหลัก (กันซ้ำ/ปนกัน)
const matches = new Map<string, ReturnType<typeof match>>();
const best = new Map<number, { heId: string; score: number }>();
for (const h of ar) {
  const heId = String(h.id), m = match(String(h.hadeeth ?? h.hadeeth_ar ?? ""), String(h.attribution ?? ""));
  matches.set(heId, m);
  if (!m.length) continue;
  const cur = best.get(m[0]!.id);
  if (!cur || m[0]!.score > cur.score || (m[0]!.score === cur.score && Number(heId) < Number(cur.heId))) best.set(m[0]!.id, { heId, score: m[0]!.score });
}
const primary = new Set<string>();

db.transaction(() => {
  for (const h of ar) {
    const heId = String(h.id), attr = String(h.attribution ?? ""), textAr = String(h.hadeeth ?? h.hadeeth_ar ?? "");
    const m = matches.get(heId)!;
    let hid: number;
    if (m.length) {
      hid = m[0]!.id; stats.matched++; if (m.length > 1) stats.multi++;
      for (const x of m) insLink.run(hid, `hadeethenc:${heId}`, x.id === hid ? null : x.id, x.score, "shingle4");
      setMatn.run(quotedMatn(textAr), hid);
      if (best.get(hid)!.heId === heId) primary.add(heId); else stats.nonPrimary++;
    } else {
      const inside = candidatesFor(attr).length > 0;
      inside ? stats.unmatchedInside6++ : stats.unmatchedOutside6++;
      if (inside && unmatchedSample.length < 12) unmatchedSample.push(`${heId} (${attr.replace(/\s+/g, " ").slice(0, 40)})`);
      hid = hadithId("hadeethenc", heId);
      const words = arabicWords(textAr).length;
      insH.run(hid, "hadeethenc", null, attr, textAr, normalizeArabic(textAr), quotedMatn(textAr), normalizeGrade(String(h.grade ?? "")), "hadeethenc", words, words <= 60 ? 1 : 0);
      primary.add(heId);
    }
    target.set(heId, hid);
    insG.run(hid, "HadeethEnc", String(h.grade ?? ""), normalizeGrade(String(h.grade ?? "")), "hadeethenc");
    for (const c of h.categories ?? []) insHT.run(hid, Number(c));
    if (primary.has(heId) && h.explanation) insEx.run(hid, "ar", h.explanation, JSON.stringify(h.hints ?? []), EXPL_SCHOLAR, WORK, `https://hadeethenc.com/ar/browse/hadith/${heId}`);
  }
  for (const lang of LANGS) {
    const items = JSON.parse(readFileSync(`${DIR}hadeeths-${lang}.json`, "utf8")).items as any[];
    for (const h of items) {
      const hid = target.get(String(h.id)); if (!hid) continue;
      const isP = primary.has(String(h.id));
      insTr.run(hid, lang, h.title ?? null, h.hadeeth, `hadeethenc:${h.id}`, h.attribution ?? null, h.grade ?? null, isP ? 1 : 0);
      if (isP && h.explanation) insEx.run(hid, lang, h.explanation, JSON.stringify(h.hints ?? []), EXPL_SCHOLAR, WORK, `https://hadeethenc.com/${lang}/browse/hadith/${h.id}`);
    }
  }
})();

const count = (sql: string) => (db.query(sql).get() as any).n as number;
const byLang = db.query("select lang, count(*) n from translations group by lang order by n desc").all() as any[];
const report = [
  "# รายงานนำเข้า HadeethEnc", `snapshot: ${fetchedAt}`, "",
  `- บททั้งหมด ${ar.length}`,
  `- **จับคู่เลขหะดีษ 6 เล่มได้ ${stats.matched} บท (${Math.round(100 * stats.matched / ar.length)}%)** · ในนั้นพบในหลายเล่ม (เช่น บุคอรี+มุสลิม) ${stats.multi}`,
  `- หลายรายการของ HadeethEnc ตรงกับหะดีษเดียวกัน: ${stats.nonPrimary} รายการเป็น "ไม่ใช่รายการหลัก" (เก็บคำแปลไว้ is_primary=0, ไม่นำคำอธิบายมาปนกัน)`,
  `- จับคู่ไม่ได้ แต่ระบุว่าอยู่ใน 6 เล่ม: ${stats.unmatchedInside6} — แสดงแบบไม่มีเลข + attribution · ตัวอย่าง: ${unmatchedSample.join(", ")}`,
  `- มาจากนอก 6 เล่ม (เช่น อะห์มัด): ${stats.unmatchedOutside6} — แสดงแบบไม่มีเลข + attribution`,
  `- คำแปลรายภาษา: ${byLang.map((r) => `${r.lang} ${r.n}`).join(" · ")}`,
  `- คำอธิบาย (ชัรห์): ${count("select count(*) n from explanations")} รายการ · หมวด: ${count("select count(*) n from topics where source_id='hadeethenc'")} (universal ${count("select count(*) n from topics where is_universal=1")})`,
  "", `เกณฑ์จับคู่: วลี 4 คำของตัวบท (ในเครื่องหมาย «») พบในบทของคัมภีร์ ≥ ${MIN_SCORE * 100}% · หลักฐานทุกคู่อยู่ในตาราง hadith_links (score)`,
];
writeFileSync(new URL("../data/import-hadeethenc.md", import.meta.url).pathname, report.join("\n"));
console.log(report.join("\n"));
