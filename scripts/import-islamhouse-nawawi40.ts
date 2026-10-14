// นำเข้าคำแปลไทย "40 หะดีษอิมามอัน-นะวะวีย์" (IslamHouse #292014, ไฟล์ DOC 2010) → แนบกับหะดีษจริงของ 6 เล่ม (ได้เลข+เกรดครบ)
// จับคู่ด้วย "ข้อความอาหรับของตัวบท" ในเล่มที่ระบุในบรรทัด رواه · ไม่จับคู่ได้ = ไม่นำเข้า (รายงานในไฟล์ data/import-nawawi40.md)
// เตรียมไฟล์: curl -o RAGDATA/hadith-dataset/islamhouse-nawawi40-th/nawawi40.doc https://d1.islamhouse.com/data/th/ih_books/th_40_hadis_annawawi.doc
//            textutil -convert txt -encoding UTF-8 nawawi40.doc   (macOS) · รัน: bun scripts/import-islamhouse-nawawi40.ts · หลัง import-hadeethenc
import { readFileSync, writeFileSync } from "node:fs";
import { openMaster } from "./lib/master";

const TXT = new URL("../RAGDATA/hadith-dataset/islamhouse-nawawi40-th/nawawi40.txt", import.meta.url).pathname;
const SRC = "islamhouse-nawawi40-th";
const db = openMaster();
db.exec(`delete from translations where source_id='${SRC}'; delete from sources where id='${SRC}';`);
db.query(`insert into sources (id,name,url,license,attribution,version,approved_by,fetched_at) values (?,?,?,?,?,?,?,?)`).run(
  SRC, "40 หะดีษอิมามอัน-นะวะวีย์ (แปลไทย) — IslamHouse", "https://islamhouse.com/th/books/292014/",
  "IslamHouse: เผยแพร่ฟรี ต้องเครดิตแหล่งและไม่แก้ข้อความ (ตามเงื่อนไขของเว็บไซต์)",
  "คำแปลไทย: หนังสือ 40 หะดีษอิมามอัน-นะวะวีย์ (IslamHouse.com)", "DOC 2010 (1431H) · IslamHouse #292014", "owner 2026-10-14 (IslamHouse เชื่อถือได้)", Date.now());

const MIN_COV = Number(process.env.MIN_COV ?? 0.6);
const norm = (s: string) => s.replace(/[ً-ٰٟۖ-ۭـ]/g, "").replace(/[إأآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^ء-ي]/g, "");
const isAr = (l: string) => /[؀-ۿ]/.test(l) && !/[฀-๿]/.test(l);
const COLL: Array<[RegExp, string]> = [[/البخاري/, "bukhari"], [/مسلم/, "muslim"], [/الترمذي/, "tirmidhi"], [/أبو ?داود|أبوداود|ابو ?داود/, "abudawud"], [/النسائي/, "nasai"], [/ابن ماجه|ابن ماجة/, "ibnmajah"]];

const L = readFileSync(TXT, "utf8").split(String.fromCharCode(0x2028)).join("\n").split("\n").map((l) => l.trim());
const heads = L.map((l, i) => ({ i, m: l.match(/^หะดีษที่\s*(\d+)\s*(.*)$/) })).filter((x) => x.m);
const hasTh = new Set((db.query("select hadith_id from translations where lang='th'").all() as any[]).map((r) => r.hadith_id));
const ins = db.query(`insert into translations (hadith_id,lang,title,text,source_type,source_id,source_ref,attribution_text,grade_text,status,disclaimer_level,is_primary)
  values (?,'th',?,?,'book',?,?,?,null,'source_approved','soft',?)`);
const rows: string[] = []; let ok = 0;
for (let k = 0; k < heads.length; k++) {
  const no = Number(heads[k]!.m![1]), title = heads[k]!.m![2]!.trim();
  const block = L.slice(heads[k]!.i + 1, k + 1 < heads.length ? heads[k + 1]!.i : L.length).filter(Boolean);
  const thIdx = block.findIndex((l) => /^ความว่า\s*:/.test(l));
  const arLines = block.slice(0, thIdx < 0 ? block.length : thIdx).filter(isAr);
  const rawi = arLines.find((l) => /^\s*(رَوَاهُ|رواه)|حَدِيْثٌ|حديث/.test(l.replace(/[ً-ٰٟ]/g, "") ) || /رَوَاهُ|رَوَاه/.test(l)) ?? "";
  const matnText = arLines.filter((l) => l !== rawi).join(" ");
  const qi = matnText.search(/["“«]/);
  const quoted = qi >= 0 ? matnText.slice(qi + 1) : matnText.slice(Math.floor(matnText.length * 0.4));
  const q = norm(quoted).slice(0, 500);
  const thai = thIdx < 0 ? "" : block[thIdx]!.replace(/^ความว่า\s*:\s*/, "").trim();
  if (q.length < 20 || !thai) { rows.push(`| ${no} | ${title} | ❌ ไม่มีตัวบท/คำแปลที่แยกได้ | |`); continue; }
  const allowed = COLL.filter(([re]) => re.test(rawi.replace(/[ً-ٰٟ]/g, ""))).map(([, c]) => c);
  const colls = allowed.length ? allowed : COLL.map(([, c]) => c);
  // ท่านนะวะวีย์ย่อ/ปรับถ้อยคำเล็กน้อย → วัด "ความครอบคลุม": สุ่มชิ้น 8 ตัวอักษรทุกๆ 8 ตำแหน่งจากตัวบท แล้วนับว่าอยู่ในบทที่สมัครกี่ส่วน
  const grams: string[] = []; for (let g = 0; g + 8 <= q.length; g += 8) grams.push(q.slice(g, g + 8));
  const cands: any[] = [];
  for (const c of colls) for (const o of db.query("select id, hadith_no, text_ar_plain from hadiths where collection = ?").all(c) as any[]) {
    const n = norm(o.text_ar_plain); let hit = 0; for (const g of grams) if (n.includes(g)) hit++;
    const cov = hit / grams.length; if (cov >= MIN_COV) cands.push({ ...o, c, len: n.length, cov });
  }
  cands.sort((a, b) => b.cov - a.cov || a.len - b.len || a.id - b.id);
  if (!cands.length) { rows.push(`| ${no} | ${title} | ❌ ไม่พบในเล่ม ${colls.join("/")} (สำนวนต่างจากต้นฉบับ) | |`); continue; }
  cands.sort((a, b) => a.len - b.len || a.id - b.id);
  const best = cands[0];
  ins.run(best.id, title, thai, SRC, `nawawi40:${no}`, `40 หะดีษอัน-นะวะวีย์ ลำดับที่ ${no}`, hasTh.has(best.id) ? 0 : 1);
  ok++; rows.push(`| ${no} | ${title} | ✅ ${best.c} ${best.hadith_no} (ครอบคลุม ${(best.cov * 100).toFixed(0)}%) | ${cands.length} |`);
}
const md = `# นำเข้า 40 หะดีษนะวะวีย์ (IslamHouse #292014)\n\nจับคู่ด้วยความครอบคลุมของข้อความอาหรับของตัวบทในเล่มที่ระบุ (เกณฑ์ ≥${MIN_COV * 100}%) · เลขอ้างอิงในเชิงอรรถของหนังสือตรงกับผล 6/11 บทของบุคอรี · ถ้ามีหลายบทตรงกัน เลือกบทที่ตัวบทกระชับที่สุด (ท่านอิมามนะวะวีย์ตัดสายรายงานออก) · **นำเข้า ${ok}/${heads.length}**\n\n| ลำดับ | หัวข้อ | ผล | จำนวนผู้สมัคร |\n|---|---|---|---|\n${rows.join("\n")}\n`;
writeFileSync(new URL("../data/import-nawawi40.md", import.meta.url).pathname, md); console.log(md);
