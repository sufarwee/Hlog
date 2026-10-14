// ดาวน์โหลดหนังสือไทยจาก IslamHouse (ที่มีไฟล์ DOC/DOCX) แล้วแปลงเป็น EPUB — รันเองบนเครื่อง ไม่เสียโทเค็น
// ต้องมี: pandoc (brew install pandoc) · macOS textutil (สำหรับ .doc รุ่นเก่า)
// รัน: bun scripts/fetch-islamhouse-books.ts [--limit 5] [--all]   (ค่าเริ่มต้น: นำร่อง 5 เล่ม)
// ผลลัพธ์: RAGDATA/books/islamhouse/{raw,epub}/ + manifest.json  (ไม่แก้ข้อความ — เปลี่ยนรูปแบบไฟล์เท่านั้น · ใส่เครดิต IslamHouse ในเมทาดาทา)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { $ } from "bun";

const ROOT = new URL("../", import.meta.url).pathname;
const SRC = ROOT + "RAGDATA/source-check/islamhouse-books-th-lo.json";
const OUT = ROOT + "RAGDATA/books/islamhouse/";
const arg = (k: string) => process.argv.indexOf(k);
const limit = process.argv.includes("--all") ? Infinity : Number(process.argv[arg("--limit") + 1]) || 5;
for (const d of ["raw", "epub"]) mkdirSync(OUT + d, { recursive: true });

const books = (JSON.parse(readFileSync(SRC, "utf8")).th as any[]).filter((b) => (b.attachments ?? []).some((a: any) => ["DOC", "DOCX"].includes(a.extension_type)));
console.log(`หนังสือไทยที่มี DOC/DOCX: ${books.length} เล่ม · จะทำ ${Math.min(limit, books.length)} เล่ม`);
const manifest: any[] = existsSync(OUT + "manifest.json") ? JSON.parse(readFileSync(OUT + "manifest.json", "utf8")) : [];
let done = 0;
for (const b of books) {
  if (done >= limit) break;
  if (manifest.some((m) => m.id === b.id && m.ok)) continue;
  const att = b.attachments.find((a: any) => a.extension_type === "DOCX") ?? b.attachments.find((a: any) => a.extension_type === "DOC");
  const ext = att.extension_type.toLowerCase(), raw = `${OUT}raw/${b.id}.${ext}`, epub = `${OUT}epub/${b.id}.epub`;
  const title = String(b.title).replace(/\s+/g, " ").trim(), author = (b.prepared_by ?? []).map((p: any) => p.title).filter(Boolean).join(", ");
  try {
    if (!existsSync(raw)) { const r = await fetch(att.url, { headers: { "User-Agent": "HlogBookFetch/0.1" } }); if (!r.ok) throw new Error("ดาวน์โหลดไม่ได้ " + r.status); await Bun.write(raw, await r.arrayBuffer()); await Bun.sleep(800); }
    let docx = raw;
    if (ext === "doc") { docx = `${OUT}raw/${b.id}.docx`; if (!existsSync(docx)) await $`textutil -convert docx -output ${docx} ${raw}`.quiet(); }
    await $`pandoc ${docx} -o ${epub} --metadata title=${title} --metadata author=${author || "IslamHouse.com"} --metadata lang=th --metadata publisher=IslamHouse.com --metadata rights=${"ที่มา: IslamHouse.com — เผยแพร่ตามเงื่อนไขของเว็บไซต์ ไม่แก้ไขข้อความ"} --toc`.quiet();
    manifest.push({ id: b.id, title, author, source: att.url, epub: `epub/${b.id}.epub`, ok: true }); done++;
    console.log("✅", b.id, title.slice(0, 60));
  } catch (e) { manifest.push({ id: b.id, title, source: att.url, ok: false, error: String(e).slice(0, 200) }); console.log("❌", b.id, title.slice(0, 50), String(e).slice(0, 80)); }
  writeFileSync(OUT + "manifest.json", JSON.stringify(manifest, null, 1));
}
console.log(`เสร็จ: แปลงสำเร็จ ${manifest.filter((m) => m.ok).length} เล่ม · ไฟล์ที่ ${OUT}epub/`);
