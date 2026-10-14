// อ่าน data/seed/puzzles.json → ตาราง puzzles ใน master.sqlite (ต้องรันหลัง import-hadeethenc เพราะผูกกับ hadith_id) · bun scripts/seed-puzzles.ts
import { readFileSync, existsSync } from "node:fs";
import { openMaster } from "./lib/master";

const root = new URL("../", import.meta.url).pathname;
const seed = JSON.parse(readFileSync(root + "data/seed/puzzles.json", "utf8"));
const db = openMaster();
db.exec("delete from puzzles");
const ins = db.query("insert into puzzles (id,image_key,grid,title_en,title_th,hadith_id,topic_id,age_group,sort) values (?,?,?,?,?,?,null,'kids',?)");
let ok = 0;
for (const p of seed.puzzles) {
  const h = db.query("select h.id, h.grade, h.word_count from hadiths h join translations t on t.hadith_id=h.id and t.lang='th' and t.is_primary=1 where h.id=?").get(p.hadith_id) as any;
  if (!h) { console.error(`✗ puzzle ${p.key}: ไม่พบหะดีษ ${p.hadith_id} ที่มีคำแปลไทย`); process.exitCode = 1; continue; }
  if (["daif", "mawdu"].includes(h.grade)) { console.error(`✗ puzzle ${p.key}: หะดีษ ${p.hadith_id} เกรดอ่อน/ปลอม`); process.exitCode = 1; continue; }
  if (!existsSync(`${root}apps/mobile/assets/puzzles/v2-${p.key}.png`)) { console.error(`✗ puzzle ${p.key}: ไม่มีไฟล์ภาพ`); process.exitCode = 1; continue; }
  ins.run(p.id, p.key, p.grid, p.title_en, p.title_th, p.hadith_id, p.id); ok++;
}
console.log(`puzzles: ${ok}/${seed.puzzles.length}`);
