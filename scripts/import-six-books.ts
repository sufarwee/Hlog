// นำเข้า 6 เล่ม: อาหรับมีสระ + เลขมาตรฐาน + เกรด (แหล่ง: fawazahmed0 — ใช้เฉพาะอาหรับ/เลข/เกรด, ไม่นำเข้าคำแปลอังกฤษ ตาม Q6/D-021)
// รัน: bun scripts/import-six-books.ts   (อ่านไฟล์ที่ดาวน์โหลดไว้ใน RAGDATA/hadith-dataset/fawazahmed0)
import { readFileSync, writeFileSync } from "node:fs";
import { normalizeArabic, arabicWords, normalizeGrade, displayGrade, hadithId, type CollectionId, type GradeNorm } from "@hlog/core";
import { openMaster } from "./lib/master";

const DIR = new URL("../RAGDATA/hadith-dataset/fawazahmed0/", import.meta.url).pathname;
const BOOKS: Array<{ id: CollectionId; ar: string; en: string; th: string; label: string; defaultGrade: string | null }> = [
  { id: "bukhari", ar: "صحيح البخاري", en: "Sahih al-Bukhari", th: "เศาะฮีห์ อัล-บุคอรีย์", label: "Sahih al-Bukhari", defaultGrade: "sahih" },
  { id: "muslim", ar: "صحيح مسلم", en: "Sahih Muslim", th: "เศาะฮีห์ มุสลิม", label: "Sahih Muslim", defaultGrade: "sahih" },
  { id: "abudawud", ar: "سنن أبي داود", en: "Sunan Abi Dawud", th: "สุนัน อบู ดาวูด", label: "Sunan Abi Dawud", defaultGrade: null },
  { id: "tirmidhi", ar: "جامع الترمذي", en: "Jami` at-Tirmidhi", th: "ญามิอ์ อัต-ติรมีซีย์", label: "Jami` at-Tirmidhi", defaultGrade: null },
  { id: "nasai", ar: "سنن النسائي", en: "Sunan an-Nasa'i", th: "สุนัน อัน-นะสาอีย์", label: "Sunan an-Nasa'i", defaultGrade: null },
  { id: "ibnmajah", ar: "سنن ابن ماجه", en: "Sunan Ibn Majah", th: "สุนัน อิบนุ มาญะฮ์", label: "Sunan Ibn Majah", defaultGrade: null },
];
// การทับศัพท์ไทยปรับให้ตรงกับคำแปลไทยของ HadeethEnc (เช่น "บันทึกโดย อัล-บุคอรีย์") — D-024 · เจ้าของตรวจได้ (GLOSSARY.md)

const db = openMaster(true);
const now = Date.now();
db.query(`insert into sources (id,name,url,license,attribution,version,approved_by,fetched_at) values (?,?,?,?,?,?,?,?)`).run(
  "fawazahmed0", "fawazahmed0/hadith-api", "https://github.com/fawazahmed0/hadith-api",
  "Unlicense (repo) — ข้อความอาหรับคลาสสิก; ไม่นำเข้าคำแปลอังกฤษ (ลิขสิทธิ์ผู้แปล)",
  "Arabic text, numbering & grades: fawazahmed0/hadith-api (compiled from sunnah.com and others)", "@1", "owner 2026-10-14 (plan B, D-021)", now);
const gseed = JSON.parse(readFileSync(new URL("../data/seed/graders.json", import.meta.url).pathname, "utf8"));
const insColl = db.query(`insert into collections (id,name_ar,name_en,name_th,sort,default_grade,compiler_title_th,compiler_title_en,compiler_th,compiler_en,compiler_ar) values (?,?,?,?,?,?,?,?,?,?,?)`);
BOOKS.forEach((b, i) => { const c = gseed.compilers[b.id]; insColl.run(b.id, b.ar, b.en, b.th, i + 1, b.defaultGrade, c.title_th, c.title_en, c.name_th, c.name_en, c.name_ar); });
insColl.run("hadeethenc", "موسوعة الأحاديث النبوية", "HadeethEnc selection", "หะดีษคัดสรร (HadeethEnc)", 9, null, null, null, null, null, null);
const insGr = db.query(`insert into graders (id,title_th,title_en,name_th,name_en,name_ar) values (?,?,?,?,?,?)`);
for (const g of gseed.graders) insGr.run(g.id, g.title_th || null, g.title_en || null, g.name_th, g.name_en, g.name_ar ?? null);

const insH = db.query(`insert into hadiths (id,collection,hadith_no,alt_no,book_no,in_book_no,ref_label,text_ar,text_ar_plain,grade,source_id,word_count,is_short)
  values (?,?,?,?,?,?,?,?,?,?,?,?,?)`);
const insG = db.query(`insert or replace into hadith_grades (hadith_id,grader,grade,grade_norm,source_id) values (?,?,?,?,?)`);

const report: string[] = ["# รายงานนำเข้า 6 เล่ม", `วันที่: ${new Date(now).toISOString()}`, ""];
const unknownGrades = new Map<string, number>();
let total = 0;

db.transaction(() => {
  for (const b of BOOKS) {
    const ar = JSON.parse(readFileSync(`${DIR}ara-${b.id}.json`, "utf8")).hadiths as any[];
    const eng = JSON.parse(readFileSync(`${DIR}eng-${b.id}.grades-only.json`, "utf8")).hadiths as any[];
    const gradesByNo = new Map<string, Array<{ name: string; grade: string }>>(eng.map((h) => [String(h.hadithnumber), h.grades ?? []]));
    let ok = 0, empty = 0; const emptyNos: string[] = []; const dist: Record<string, number> = {};
    for (const h of ar) {
      const no = String(h.hadithnumber); const text = String(h.text ?? "").trim();
      if (!text) { empty++; if (emptyNos.length < 15) emptyNos.push(no); continue; }   // ไม่เติมเอง — บันทึกในรายงาน
      const id = hadithId(b.id, no);
      const norms: GradeNorm[] = [];
      const gs = gradesByNo.get(no) ?? [];
      if (b.defaultGrade) norms.push("sahih");
      for (const g of gs) {
        const n = normalizeGrade(g.grade); norms.push(n);
        if (n === "unknown") unknownGrades.set(g.grade, (unknownGrades.get(g.grade) ?? 0) + 1);
      }
      const grade = norms.length ? displayGrade(norms) : "unknown";
      dist[grade] = (dist[grade] ?? 0) + 1;
      const words = arabicWords(text).length;
      insH.run(id, b.id, no, h.arabicnumber != null ? String(h.arabicnumber) : null, h.reference?.book ?? null,
        h.reference?.hadith != null ? String(h.reference.hadith) : null, `${b.label} ${no}`, text, normalizeArabic(text),
        grade, "fawazahmed0", words, words <= 60 ? 1 : 0);
      if (b.defaultGrade) insG.run(id, "compilation", `Sahih (${b.en})`, "sahih", "fawazahmed0");
      for (const g of gs) insG.run(id, g.name, g.grade, normalizeGrade(g.grade), "fawazahmed0");
      ok++;
    }
    total += ok;
    report.push(`## ${b.en}`, `- นำเข้า ${ok} บท · ข้อความว่างในต้นทาง (ข้ามไว้ ไม่เติมเอง) ${empty} บท${emptyNos.length ? ` เช่น ${emptyNos.join(", ")}` : ""}`,
      `- เกรดที่แสดง: ${Object.entries(dist).map(([k, v]) => `${k} ${v}`).join(" · ")}`, "");
  }
})();

report.push("## สตริงเกรดที่จัดหมวดไม่ได้ (unknown) — ต้องเพิ่มใน core/grades.ts หรือให้เจ้าของตัดสิน",
  ...[...unknownGrades.entries()].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([g, n]) => `- \`${g}\` × ${n}`), "",
  `**รวม ${total} บท**`);
writeFileSync(new URL("../data/import-six-books.md", import.meta.url).pathname, report.join("\n"));
console.log(report.join("\n"));
