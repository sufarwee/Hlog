// นำเข้าคำแปลอังกฤษ 6 เล่มจากชุด AhmedBaset/hadith-json (ขูดมาจาก sunnah.com) — เจ้าของอนุมัติ 2026-10-14 (D-031, S-12) · รับความเสี่ยงลิขสิทธิ์ไว้
// เลขในไฟล์เป็นลำดับต่อเนื่อง ไม่ใช่เลขอ้างอิงมาตรฐาน → จับคู่ด้วย "ข้อความอาหรับ" เท่านั้น และต้องผ่านเงื่อนไขเข้ม: 1:1 ทั้งสองฝั่ง + ความยาวใกล้กัน
// ทุกแถวมี source_id='sunnah-com-en' → ถอดทั้งชุดได้ด้วยคำสั่งเดียว (--remove)
// รัน: bun scripts/import-sunnah-english.ts [path ของ repo hadith-json] · ลำดับ pipeline: หลัง import-hadeethenc
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { openMaster } from "./lib/master";

const REPO = process.argv.slice(2).find((a) => a.startsWith("/")) ?? new URL("../RAGDATA/hadith-dataset/ahmedbaset/repo/", import.meta.url).pathname;
const SRC = "sunnah-com-en";
const db = openMaster();
const wipe = () => { db.exec(`delete from translations where source_id='${SRC}'; delete from sources where id='${SRC}';`); };
wipe();
if (process.argv.includes("--remove")) { console.log("ถอดชุด sunnah-com-en แล้ว"); process.exit(0); }
if (!existsSync(REPO + "db")) throw new Error("ไม่พบ repo: " + REPO);

const norm = (s: string) => s.replace(/[ً-ٰٟۖ-ۭـ]/g, "").replace(/[إأآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^ء-ي]/g, "");
const sha = (await Bun.$`git -C ${REPO} rev-parse --short HEAD`.text().catch(() => "")).trim() || "unknown";
db.query(`insert into sources (id,name,url,license,attribution,version,approved_by,fetched_at) values (?,?,?,?,?,?,?,?)`).run(
  SRC, "Sunnah.com — English translations (ผ่านชุดข้อมูล AhmedBaset/hadith-json)", "https://sunnah.com",
  "ไม่ระบุ license — เจ้าของโครงการอนุมัติให้ใช้ (2026-10-14) พร้อมรับความเสี่ยงลิขสิทธิ์ของผู้แปลเดิม · ถอดทั้งชุดได้ด้วย import-sunnah-english.ts --remove",
  "English translation: sunnah.com (ตามคัมภีร์แต่ละเล่ม)", `hadith-json@${sha}`, "owner 2026-10-14", Date.now());

const hasEn = new Set((db.query("select hadith_id from translations where lang='en'").all() as any[]).map((r) => r.hadith_id));
const ins = db.query(`insert into translations (hadith_id,lang,title,text,source_type,source_id,source_ref,attribution_text,grade_text,status,disclaimer_level,is_primary)
  values (?,'en',null,?,'dataset',?,?,?,null,'source_approved','soft',?)`);
const report: string[] = []; let total = 0;
for (const coll of ["bukhari", "muslim", "abudawud", "tirmidhi", "nasai", "ibnmajah"]) {
  const file = JSON.parse(readFileSync(`${REPO}db/by_book/the_9_books/${coll}.json`, "utf8")).hadiths as any[];
  const ours = db.query("select id, text_ar_plain from hadiths where collection = ?").all(coll) as any[];
  const key = (t: string) => t.slice(-80);
  const oursBy = new Map<string, any[]>(), fileBy = new Map<string, any[]>();
  for (const o of ours) { o.n = norm(o.text_ar_plain); (oursBy.get(key(o.n)) ?? oursBy.set(key(o.n), []).get(key(o.n))!).push(o); }
  for (const f of file) { f.n = norm(f.arabic); (fileBy.get(key(f.n)) ?? fileBy.set(key(f.n), []).get(key(f.n))!).push(f); }
  let ok = 0, amb = 0, miss = 0, lenBad = 0, noEn = 0;
  db.exec("begin");
  for (const f of file) {
    const k = key(f.n); const o = oursBy.get(k);
    if (!o) { miss++; continue; }
    if (o.length !== 1 || fileBy.get(k)!.length !== 1) { amb++; continue; }
    const ratio = f.n.length / o[0].n.length; if (ratio < 0.6 || ratio > 1.6) { lenBad++; continue; }
    const body = String(f.english?.text ?? "").replace(/\s+/g, " ").trim(); if (!body) { noEn++; continue; }
    const narr = String(f.english?.narrator ?? "").replace(/\s+/g, " ").trim();
    ins.run(o[0].id, narr ? `${narr} ${body}` : body, SRC, `sunnah:${coll}:${f.idInBook}`, narr || null, hasEn.has(o[0].id) ? 0 : 1);
    ok++;
  }
  db.exec("commit"); total += ok;
  report.push(`| ${coll} | ${file.length} | ${ok} | ${amb} | ${lenBad} | ${miss} | ${noEn} |`);
}
const md = `# นำเข้าอังกฤษจาก sunnah.com (ผ่าน AhmedBaset/hadith-json@${sha})\n\nจับคู่ด้วยข้อความอาหรับ (ท้าย 80 ตัวอักษร, 1:1 ทั้งสองฝั่ง, ความยาว 0.6–1.6 เท่า) · เลขในไฟล์ไม่ใช่เลขมาตรฐาน จึงไม่ใช้เลขจับคู่\n\n| เล่ม | ในไฟล์ | นำเข้า | กำกวม | ความยาวผิดปกติ | ไม่พบ | ไม่มีอังกฤษ |\n|---|---|---|---|---|---|---|\n${report.join("\n")}\n\nรวมนำเข้า **${total}** บท · แหล่ง: \`${SRC}\` (ถอดทั้งชุด: bun scripts/import-sunnah-english.ts --remove)\n`;
writeFileSync(new URL("../data/import-sunnah-english.md", import.meta.url).pathname, md); console.log(md);
