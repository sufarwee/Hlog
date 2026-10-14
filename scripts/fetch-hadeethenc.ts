// ดึงข้อมูล HadeethEnc เก็บสำเนาดิบไว้ใน RAGDATA (ไม่แก้เนื้อหา — Terms ข้อ 1) · รันซ้ำได้: ภาษาที่มีไฟล์แล้วจะข้าม (ลบไฟล์เพื่อดึงใหม่)
// รัน: bun scripts/fetch-hadeethenc.ts
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const OUT = new URL("../RAGDATA/hadith-dataset/hadeethenc/", import.meta.url).pathname;
const API = "https://hadeethenc.com/api/v1";
const UA = { "User-Agent": "HlogImport/0.1 (Hlog education app; follows HadeethEnc terms)" };
export const LANGS = ["ar", "en", "th", "vi", "zh", "km", "my", "ja", "ms", "id"] as const;
mkdirSync(OUT, { recursive: true });

async function get(url: string, tries = 4): Promise<any> {
  for (let i = 1; ; i++) {
    await Bun.sleep(400);                                   // สุภาพ: ~2.5 คำขอ/วินาที
    try { const r = await fetch(url, { headers: UA }); if (r.ok) return await r.json(); throw new Error(String(r.status)); }
    catch (e) { if (i >= tries) throw e; await Bun.sleep(2000 * i); }
  }
}

// 1) รายการ id ทั้งหมด + ภาษาที่แต่ละบทมี (ดึงจากภาษาอาหรับซึ่งครบ 100%)
const idsFile = OUT + "ids.json";
let ids: Record<string, string[]>;
if (existsSync(idsFile)) ids = JSON.parse(readFileSync(idsFile, "utf8"));
else {
  ids = {};
  for (const root of await get(`${API}/categories/roots/?language=ar`))
    for (let page = 1; ; page++) {
      const d = await get(`${API}/hadeeths/list/?language=ar&category_id=${root.id}&page=${page}&per_page=50`);
      for (const h of d.data) ids[h.id] = h.translations ?? [];
      if (page >= Number(d.meta?.last_page ?? 1)) break;
    }
  writeFileSync(idsFile, JSON.stringify(ids));
}
console.log("บททั้งหมด:", Object.keys(ids).length);

// 2) หมวดหมู่ทุกภาษา + เนื้อหาเต็มทุกภาษา (ทีละ 50 บท)
for (const lang of LANGS) {
  const catFile = `${OUT}categories-${lang}.json`;
  if (!existsSync(catFile)) writeFileSync(catFile, JSON.stringify(await get(`${API}/categories/list/?language=${lang}`)));
  const file = `${OUT}hadeeths-${lang}.json`;
  if (existsSync(file)) { console.log(lang, "มีแล้ว ข้าม"); continue; }
  const want = Object.entries(ids).filter(([, t]) => lang === "ar" || t.includes(lang)).map(([id]) => id);
  const all: any[] = [];
  for (let i = 0; i < want.length; i += 50) {
    const batch = await get(`${API}/hadeeths/multiple/?language=${lang}&ids=${want.slice(i, i + 50).join(",")}`);
    all.push(...(Array.isArray(batch) ? batch : batch.data ?? []));
    process.stdout.write(`\r${lang}: ${all.length}/${want.length}`);
  }
  writeFileSync(file, JSON.stringify({ lang, fetchedAt: new Date().toISOString(), count: all.length, items: all }));
  console.log();
}
writeFileSync(OUT + "FETCH_INFO.md", `ดึงจาก ${API} เมื่อ ${new Date().toISOString()}\nTerms: ห้ามแก้ไขเนื้อหา, ต้องอ้าง HadeethEnc.com, เก็บเวอร์ชัน, อัปเดตตามต้นทาง, ห้ามโฆษณาไม่เหมาะสมข้างเนื้อหา\n`);
