// ค้นภาพบน Wikimedia Commons พร้อมสัญญาอนุญาต/ผู้สร้าง — ใช้เลือกภาพสำหรับเกม (ใช้เฉพาะ Public domain / CC0 / CC BY / CC BY-SA เท่านั้น)
// รัน: bun scripts/commons-search.ts "คำค้น" [จำนวน=6]
const q = process.argv[2] ?? "", n = Number(process.argv[3] ?? 6);
const ALLOWED = /^(public domain|pd[- ]|cc0|cc[- ]by(-sa)?[- ]?\d?)/i;
async function api(p: Record<string, string>, tries = 4): Promise<any> {
  for (let i = 0; i < tries; i++) {
    const r = await raw(p); const t = await r.text();
    try { return JSON.parse(t); } catch { await Bun.sleep(15000 * (i + 1)); }        // ถูกจำกัดอัตราเรียก → รอแล้วลองใหม่
  }
  throw new Error("Commons ตอบไม่ได้ (ถูกจำกัดอัตรา) — ลองใหม่ภายหลัง");
}
const raw = (p: Record<string, string>) => fetch("https://commons.wikimedia.org/w/api.php?" + new URLSearchParams({ format: "json", origin: "*", ...p }), { headers: { "User-Agent": "HlogImageCheck/0.1 (educational app; contact owner)" } })

const s = await api({ action: "query", list: "search", srsearch: process.env.ANY ? q : `${q} filetype:bitmap`, srnamespace: "6", srlimit: String(n * 3) });
const titles = (s.query?.search ?? []).map((x: any) => x.title as string);
const info = await api({ action: "query", titles: titles.join("|"), prop: "imageinfo", iiprop: "url|size|extmetadata", iiurlwidth: "1024" });
const strip = (h: string) => String(h ?? "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
let shown = 0;
for (const p of Object.values(info.query?.pages ?? {}) as any[]) {
  const ii = p.imageinfo?.[0]; if (!ii) continue; const m = ii.extmetadata ?? {};
  const lic = strip(m.LicenseShortName?.value); if (!ALLOWED.test(lic)) continue;
  if (!process.env.ANY && (ii.width < 1200 || ii.height < 700)) continue;
  console.log(`${p.title}\n   ${ii.width}×${ii.height} · ${lic} · ผู้สร้าง: ${strip(m.Artist?.value).slice(0, 60)}\n   ${ii.descriptionurl}`);
  if (++shown >= n) break;
}
if (!shown) console.log("(ไม่พบภาพที่ผ่านเงื่อนไขสัญญาอนุญาต/ขนาด)");
