// ตรรกะรวม "pack" ข้อมูลเสริมเข้า DB หลักในเครื่อง (D-022) — ใช้ร่วมกันทั้งแอป (expo-sqlite) และ test (bun:sqlite)
// ขั้นตอนในแอป: ดาวน์โหลด .gz → แตกไฟล์ → ATTACH เป็น `pack` → mergeAttachedPack → DETACH → ลบไฟล์
export interface PackInfo { id: string; titleTh: string; descTh: string; approxMB: number; requires: string[]; kind: "hadith" | "lang" }

/** pack ที่ผู้ใช้เลือกโหลดได้ (ชื่อต้องตรงกับที่ scripts/build-bundle.ts สร้าง) */
export const PACKS: PackInfo[] = [
  { id: "full", titleTh: "หะดีษครบทุกบทของ 6 เล่ม", descTh: "ตัวบทอาหรับ เลข และเกรด ของหะดีษที่เหลือทั้งหมด (ตอนนี้ในแอปมีชุดคัดสรรประมาณ 2,300 บท)", approxMB: 16.3, requires: [], kind: "hadith" },
  { id: "en-sunnah", titleTh: "คำแปลอังกฤษครบทุกบท", descTh: "คำแปลอังกฤษ ~25,500 บท ที่มา: Sunnah.com · ต้องโหลด 'หะดีษครบทุกบท' ก่อน", approxMB: 6.8, requires: ["full"], kind: "hadith" },
];

export type PackExec = (sql: string) => Promise<void>;
export type PackRows = (sql: string) => Promise<any[]>;

/** รวมตารางทุกตารางของ pack ที่ ATTACH ไว้เป็นชื่อ `pack` เข้า main · คืนจำนวนแถวต่อตาราง */
export async function mergeAttachedPack(exec: PackExec, rows: PackRows): Promise<Record<string, number>> {
  const tables = (await rows("select name from pack.sqlite_master where type='table' and name not like 'sqlite_%'")).map((r) => r.name as string);
  const done: Record<string, number> = {};
  for (const t of tables) {
    if (t === "bundle_meta") continue;                                          // main เก็บ meta ของตัวเอง
    if (t === "search_rows") {                                                  // ค้นหา: เติมลง FTS5 ของ main (ถ้ามี)
      const hasFts = (await rows("select name from main.sqlite_master where name='search'")).length > 0;
      if (hasFts) await exec("insert into main.search (hadith_id, lang, body) select hadith_id, lang, body from pack.search_rows");
      continue;
    }
    await exec(`insert or replace into main.${t} select * from pack.${t}`);
    done[t] = Number((await rows(`select count(*) c from pack.${t}`))[0]?.c ?? 0);
  }
  return done;
}

/** pack ที่ยังไม่ได้ติดตั้งแต่ติดตั้งได้ (ครบเงื่อนไข requires) */
export function installable(installed: string[]): PackInfo[] {
  return PACKS.filter((p) => !installed.includes(p.id) && p.requires.every((r) => installed.includes(r)));
}
