// เล่มย่อย (book) ของ 6 คัมภีร์: เลขเล่ม + ชื่ออังกฤษตามต้นฉบับ (fawazahmed0 metadata.sections) + จำนวนหะดีษของเล่มนั้น
// ไม่มีชื่อไทย (ห้ามแต่งเอง) · รันซ้ำได้ (ไม่สร้าง master ใหม่) · ลำดับ pipeline: หลัง import-six-books
// รัน: bun scripts/import-book-sections.ts
import { readFileSync } from "node:fs";
import { openMaster } from "./lib/master";

const DIR = new URL("../RAGDATA/hadith-dataset/fawazahmed0/", import.meta.url).pathname;
const db = openMaster();
db.exec(`create table if not exists book_sections (collection text not null references collections(id), book_no integer not null, name_en text not null, total integer not null, primary key (collection, book_no));
         delete from book_sections;`);
const ins = db.query("insert into book_sections (collection, book_no, name_en, total) values (?,?,?,?)");
let n = 0;
db.transaction(() => {
  for (const id of ["bukhari", "muslim", "abudawud", "tirmidhi", "nasai", "ibnmajah"]) {
    const d = JSON.parse(readFileSync(`${DIR}ara-${id}.json`, "utf8"));
    const names: Record<string, string> = d.metadata?.sections ?? {};
    const count = new Map<number, number>();
    for (const h of d.hadiths as any[]) { if (!String(h.text ?? "").trim()) continue; const b = Number(h.reference?.book); if (Number.isFinite(b)) count.set(b, (count.get(b) ?? 0) + 1); }
    for (const [b, total] of [...count].sort((a, c) => a[0] - c[0])) {
      const name = String(names[String(b)] ?? "").trim();
      ins.run(id, b, b === 0 ? "Unassigned in source (no book number)" : name || `Book ${b}`, total); n++;   // เล่มย่อย 0 = บทที่แหล่งข้อมูลไม่ระบุเล่ม (รวมไว้ให้ครบ ไม่ซ่อน)
    }
  }
})();
console.log("เล่มย่อยที่นำเข้า:", n);
for (const r of db.query("select collection, count(*) c, sum(total) t from book_sections group by 1").all() as any[]) console.log(" ", r.collection, r.c, "เล่มย่อย", r.t, "หะดีษ");
