// สร้าง "packs" SQLite จาก data/master.sqlite → data/bundles/  (D-022)
//   base      ชุดคัดสรร (บทที่มีคำแปล): อาหรับ + เกรด + หมวด/อารมณ์ + อังกฤษ   → ฝังในแอป
//   lang-xx   คำแปล + คำอธิบาย ของภาษา xx                                    → th ฝังในแอป, ภาษาอื่นโหลดเมื่อเลือก
//   ar-sharh  คำอธิบายภาษาอาหรับ                                            → โหลดเมื่อเปิดดู
//   full      บทที่เหลือของ 6 เล่ม (อาหรับ+เลข+เกรด)                           → โหลดเบื้องหลัง
// แอปรวม pack เข้า DB ในเครื่องด้วย: ATTACH pack; INSERT OR REPLACE INTO main.<t> SELECT * FROM pack.<t> (ทุกตารางที่ pack มี)
// ค้นหา: แต่ละ pack มี search_rows(hadith_id, lang, body) → แอปเติมลง FTS5 ในเครื่อง
// รัน: bun scripts/build-bundle.ts [version]
import { Database } from "bun:sqlite";
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { MASTER } from "./lib/master";

const version = Number(process.argv[2] ?? 1);
const OUT = new URL("../data/bundles/", import.meta.url).pathname;
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
const CURATED = "('hadeethenc','islamhouse-nawawi40-th')";   // แหล่งที่เล็กและคัดสรรแล้ว → ฝังในแอป
const SELECTED = `select hadith_id from m.translations where source_id in ${CURATED}`;   // ชุดคัดสรร = เฉพาะบทที่มีคำแปลจาก HadeethEnc (อังกฤษชุดใหญ่ sunnah-com-en แยกเป็น pack en-sunnah)
const EMBEDDED = ["base", "lang-th"];

function pack(name: string, fill: (db: Database) => void) {
  const file = `${OUT}${name}-v${version}.sqlite`;
  const db = new Database(file, { create: true });
  db.exec(`ATTACH '${MASTER}' AS m;`);
  const ddl = new Map((db.query("select name, sql from m.sqlite_master where type='table' and sql is not null and name not like 'sqlite_%'").all() as any[]).map((r) => [r.name, r.sql]));
  const make = (t: string) => db.exec(ddl.get(t)!);
  db.exec("CREATE TABLE search_rows (hadith_id INTEGER NOT NULL, lang TEXT NOT NULL, body TEXT NOT NULL);");
  (db as any).make = make;
  fill(db);
  db.exec("DETACH m; VACUUM;"); db.close();
  const gz = gzipSync(readFileSync(file), { level: 9 }); writeFileSync(file + ".gz", gz);
  rmSync(file);
  return { name, file: `${name}-v${version}.sqlite.gz`, gzBytes: gz.length, sha256: new Bun.CryptoHasher("sha256").update(gz).digest("hex"), embedded: EMBEDDED.includes(name) };
}
const copy = (db: Database, t: string, where = "") => { (db as any).make(t); db.exec(`insert into ${t} select * from m.${t} ${where};`); };

const packs = [];
packs.push(pack("base", (db) => {
  for (const t of ["sources", "collections", "book_sections", "graders", "topics", "moods", "mood_topics", "mood_picks", "vocab", "vocab_meanings", "puzzles", "bundle_meta"]) copy(db, t);
  copy(db, "hadiths", `where id in (${SELECTED})`);
  for (const t of ["hadith_grades", "hadith_links", "hadith_topics", "hadith_vocab"]) copy(db, t, `where hadith_id in (${SELECTED})`);
  copy(db, "translations", `where lang = 'en' and source_id in ${CURATED}`);
  db.exec("insert into search_rows select id, 'ar', text_ar_plain from hadiths; insert into search_rows select hadith_id, 'en', coalesce(title,'')||' '||text from translations;");
  db.query("insert into bundle_meta (version, built_at, counts) values (?,?,?)").run(version, Date.now(), "{}");
}));
const langs = (new Database(MASTER, { readonly: true }).query("select distinct lang from translations where lang <> 'en'").all() as any[]).map((r) => r.lang);
for (const l of langs) packs.push(pack(`lang-${l}`, (db) => {
  copy(db, "translations", `where lang = '${l}'`); copy(db, "explanations", `where lang = '${l}'`);
  db.exec(`insert into search_rows select hadith_id, '${l}', coalesce(title,'')||' '||text from translations;`);
}));
// อังกฤษชุดใหญ่ (sunnah.com) — โหลดเมื่อผู้ใช้เลือก "อังกฤษครบทุกบท" · ต้องมี source row ของตัวเองมาด้วย
packs.push(pack("en-sunnah", (db) => {
  copy(db, "sources", "where id = 'sunnah-com-en'"); copy(db, "translations", "where source_id = 'sunnah-com-en'");
  db.exec("insert into search_rows select hadith_id, 'en', text from translations;");
}));
packs.push(pack("lang-en-sharh", (db) => copy(db, "explanations", "where lang = 'en'")));
packs.push(pack("ar-sharh", (db) => copy(db, "explanations", "where lang = 'ar'")));
packs.push(pack("full", (db) => {
  copy(db, "hadiths", `where id not in (${SELECTED})`);
  copy(db, "hadith_grades", `where hadith_id not in (${SELECTED})`);
  db.exec("insert into search_rows select id, 'ar', text_ar_plain from hadiths;");
}));

// ---- embedded.db: base + ภาษาไทย รวมเป็นไฟล์เดียว (SQLiteProvider นำเข้าจาก asset ได้ทีละไฟล์) → ฝังใน apps/mobile/assets/data/ ----
const MOBILE_ASSETS = new URL("../apps/mobile/assets/data/", import.meta.url).pathname;
mkdirSync(MOBILE_ASSETS, { recursive: true });
for (const f of require("node:fs").readdirSync(MOBILE_ASSETS)) if (/^embedded-v\d+\.db$/.test(f)) rmSync(MOBILE_ASSETS + f);
{
  const file = `${MOBILE_ASSETS}embedded-v${version}.db`;
  const db = new Database(file, { create: true });
  db.exec(`ATTACH '${MASTER}' AS m;`);
  const ddl = new Map((db.query("select name, sql from m.sqlite_master where type='table' and sql is not null and name not like 'sqlite_%'").all() as any[]).map((r) => [r.name, r.sql]));
  const idx = (db.query("select sql from m.sqlite_master where type='index' and sql is not null").all() as any[]).map((r) => r.sql as string);
  for (const t of ["sources","collections","book_sections","graders","topics","moods","mood_topics","mood_picks","vocab","vocab_meanings","puzzles","bundle_meta","hadiths","hadith_grades","hadith_links","hadith_topics","hadith_vocab","translations","explanations"]) db.exec(ddl.get(t)!);
  for (const t of ["sources","collections","book_sections","graders","topics","moods","mood_topics","mood_picks","vocab","vocab_meanings","puzzles"]) db.exec(`insert into ${t} select * from m.${t}`);
  db.exec(`insert into hadiths select * from m.hadiths where id in (${SELECTED});`);
  for (const t of ["hadith_grades","hadith_links","hadith_topics","hadith_vocab"]) db.exec(`insert into ${t} select * from m.${t} where hadith_id in (select id from hadiths);`);
  db.exec(`insert into translations select * from m.translations where lang in ('en','th') and source_id in ${CURATED};`);
  db.exec("insert into explanations select * from m.explanations where lang = 'th';");
  for (const sql of idx) { try { db.exec(sql); } catch {} }
  db.exec(`CREATE VIRTUAL TABLE search USING fts5(hadith_id UNINDEXED, lang UNINDEXED, body, tokenize='unicode61 remove_diacritics 2');
           INSERT INTO search select id,'ar',text_ar_plain from hadiths; INSERT INTO search select hadith_id, lang, coalesce(title,'')||' '||text from translations;`);
  db.query("insert into bundle_meta (version, built_at, counts) values (?,?,?)").run(version, Date.now(), JSON.stringify({ embedded: true, langs: ["en", "th"] }));
  db.exec("DETACH m; VACUUM;"); db.close();
  console.log(`📱 apps/mobile/assets/data/embedded-v${version}.db  ${(statSync(file).size / 1048576).toFixed(1)} MB (ไม่บีบอัด — app store บีบให้เอง)`);
}

const total = (f: (p: any) => boolean) => packs.filter(f).reduce((n, p) => n + p.gzBytes, 0);
writeFileSync(`${OUT}latest.json`, JSON.stringify({ version, builtAt: new Date().toISOString(), packs }, null, 2));
const mb = (n: number) => (n / 1048576).toFixed(2) + " MB";
for (const p of packs) console.log(`${p.embedded ? "📦" : "☁ "} ${p.name.padEnd(14)} ${mb(p.gzBytes).padStart(9)}`);
console.log(`ฝังในแอป (gzip): ${mb(total((p) => p.embedded))} · ทั้งหมด: ${mb(total(() => true))}`);
