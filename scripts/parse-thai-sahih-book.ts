// แยกหะดีษจากหนังสือ "หะดีษ ซอเฮี๊ยะฮ์ เล่ม 1-9" (ไฟล์ Word ของเจ้าของ) เป็นหน่วยย่อย ใช้ "วัดผล" ก่อนนำเข้า — ผลเก็บใน RAGDATA (ไม่ commit)
// ⚠ ลิขสิทธิ์หนังสือเป็นของผู้เขียน/ผู้แปล/สำนักพิมพ์ — ห้ามนำเข้าแอปจนกว่าได้รับอนุญาต (SOURCES.md S-11)
// รัน: bun scripts/parse-thai-sahih-book.ts "<โฟลเดอร์ที่มี 1.docx..9.docx>"
import { readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { $ } from "bun";

const DIR = process.argv[2] ?? "/Users/sufarwee/Downloads/hadith(หะดีษ ซอเฮี๊ยะฮ์ เล่ม 1- 9) docx ver";
const OUT = new URL("../RAGDATA/hadith-dataset/thai-books/", import.meta.url).pathname; mkdirSync(OUT, { recursive: true });

async function paragraphs(file: string): Promise<string[]> {
  const xml = await $`unzip -p ${file} word/document.xml`.text();
  return [...xml.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)].map((m) => [...m[0].matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((t) => t[1]).join("").replace(/\s+/g, " ").trim()).filter(Boolean);
}
const isStart = (p: string) => /^(และ)?เล่า(จาก)?/.test(p);
const isAttr = (p: string) => /^ราย(งาน|เงาน)/.test(p);
const BOOKS: Array<[RegExp, string]> = [[/บุคอรี|มุคอรี|บุคอรีย์|บุคอรี่/, "bukhari"], [/มุสลิม/, "muslim"], [/อะบู\s?ดาวูด|อบู\s?ดาวูด/, "abudawud"], [/ติรมิซี|ติรมีซี/, "tirmidhi"], [/นะซาอี|นะสาอี/, "nasai"], [/อิบนุ\s?มาญะ/, "ibnmajah"], [/อะหมัด|อะห์มัด/, "ahmad"]];
const GRADE: Array<[RegExp, string]> = [[/ดออีฟ|ดะอีฟ|เฎาะอีฟ|ฎออีฟ|อ่อน/, "daif"], [/เศาะฮีหะห์|เศาะฮีห์|เศาะฮีหฺ|เศาะหีห์|ซอเฮี๊ยะ|ซอเหียะ|ซอฮีฮฺ|ซอเฮียะ|ซอฮีห์/, "sahih"], [/หะซัน|ฮะซัน|หาซัน|หะสัน/, "hasan"]];

const units: any[] = [];
for (let v = 1; v <= 9; v++) {
  const P = await paragraphs(`${DIR}/${v}.docx`);
  let part = "", chapter = "", cur: string[] | null = null;
  for (const p of P) {
    if (/^ภาค\s/.test(p)) { part = p.replace(/\s*\d+$/, ""); continue; }
    if (/^บทที่/.test(p)) { chapter = p; continue; }
    if (isStart(p)) { cur = [p]; continue; }
    if (cur && isAttr(p)) {
      const attr = p, text = cur.join(" ");
      units.push({ vol: v, part, chapter, text, attr, books: BOOKS.filter(([re]) => re.test(attr)).map(([, k]) => k), grade: GRADE.find(([re]) => re.test(attr))?.[1] ?? null });
      cur = null; continue;
    }
    if (cur && cur.length < 12) cur.push(p);   // ย่อหน้าต่อเนื่องของหะดีษเดียวกัน
  }
}
writeFileSync(OUT + "units.json", JSON.stringify(units));
const by = (f: (u: any) => string) => units.reduce((m, u) => (m[f(u)] = (m[f(u)] ?? 0) + 1, m), {} as Record<string, number>);
console.log("หน่วยหะดีษที่แยกได้:", units.length);
console.log("ต่อเล่ม:", by((u) => "เล่ม" + u.vol));
console.log("เกรดที่ระบุในบรรทัดอ้างอิง:", by((u) => u.grade ?? "ไม่ระบุ"));
console.log("จำนวนคัมภีร์ที่อ้างต่อบท:", by((u) => String(u.books.length)));
console.log("มีอ้าง Bukhari/Muslim:", units.filter((u) => u.books.some((b: string) => b === "bukhari" || b === "muslim")).length);
console.log("ความยาวข้อความเฉลี่ย:", Math.round(units.reduce((s, u) => s + u.text.length, 0) / units.length), "ตัวอักษร");
