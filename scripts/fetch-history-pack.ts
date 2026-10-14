// ดึงภาพจริงจาก Wikimedia Commons + ข้อความประวัติจาก Wikipedia ตาม data/seed/history-sources.json
// → apps/mobile/assets/history/<key>.webp (ตัดกลางเป็นสี่เหลี่ยมจัตุรัส 1024) + data/seed/history.json (สัญญาอนุญาต/ผู้สร้าง/ลิงก์ทุกชิ้น)
// ต้องมี: sips (macOS) + cwebp · เรียกช้าๆ (Wikimedia จำกัดอัตรา) · รันซ้ำได้ (ข้ามชิ้นที่มีแล้ว, --force ทำใหม่)
// รัน: bun scripts/fetch-history-pack.ts [--force]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { $ } from "bun";

const ROOT = new URL("../", import.meta.url).pathname;
const ALL = JSON.parse(readFileSync(new URL("../data/seed/history-sources.json", import.meta.url).pathname, "utf8")).items as any[];
const only = (process.argv.find((a) => a.startsWith("--only="))?.slice(7) ?? "").split(",").filter(Boolean);   // --only=kaaba,djenne : ทำเฉพาะบางรายการ
const SRC = (JSON.parse(readFileSync(ROOT + "data/seed/history-sources.json", "utf8")).items as any[]).filter((x) => !only.length || only.includes(x.key));
const OUT_JSON = ROOT + "data/seed/history.json", ASSETS = ROOT + "apps/mobile/assets/history/", RAW = ROOT + "RAGDATA/images/history/raw/";
mkdirSync(ASSETS, { recursive: true }); mkdirSync(RAW, { recursive: true });
const UA = { "User-Agent": "HlogImageFetch/0.2 (https://github.com/sufarwee/Hlog; educational hadith app; low-volume script) bun" };
const force = process.argv.includes("--force");
const strip = (h: unknown) => String(h ?? "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
async function getJson(url: string): Promise<any> {
  for (let i = 0; i < 5; i++) { await Bun.sleep(9000); const t = await (await fetch(url, { headers: UA })).text(); try { return JSON.parse(t); } catch { await Bun.sleep(20000 * (i + 1)); } }
  throw new Error("ตอบไม่ได้: " + url.slice(0, 90));
}
const done: Record<string, any> = existsSync(OUT_JSON) ? Object.fromEntries((JSON.parse(readFileSync(OUT_JSON, "utf8")).items as any[]).map((x) => [x.key, x])) : {};

for (const it of SRC) {
  if (!force && done[it.key] && existsSync(`${ASSETS}${it.key}.webp`)) { console.log("ข้าม (มีแล้ว)", it.key); continue; }
  try {
    const okLic = (l: string) => /^(public domain|pd|cc0|cc by(-sa)? )/i.test(l);
    let ii: any, m: any = {}, lic = "";
    if (it.commons) {
      const info = (await getJson("https://commons.wikimedia.org/w/api.php?" + new URLSearchParams({ action: "query", format: "json", titles: it.commons, prop: "imageinfo", iiprop: "url|size|extmetadata", iiurlwidth: "1024" }))).query.pages;
      ii = (Object.values(info)[0] as any).imageinfo?.[0]; if (!ii) throw new Error("ไม่พบไฟล์ " + it.commons);
      m = ii.extmetadata ?? {}; lic = strip(m.LicenseShortName?.value);
    } else {   // ค้นหา: เลือกภาพแรกที่สัญญาอนุญาตผ่าน และมีขนาดพอ (ผู้ดูแลต้องตรวจตาภายหลัง)
      const sr = await getJson("https://commons.wikimedia.org/w/api.php?" + new URLSearchParams({ action: "query", format: "json", list: "search", srsearch: `${it.search} filetype:bitmap`, srnamespace: "6", srlimit: "15" }));
      const titles = (sr.query?.search ?? []).map((x: any) => x.title as string);
      const info = (await getJson("https://commons.wikimedia.org/w/api.php?" + new URLSearchParams({ action: "query", format: "json", titles: titles.join("|"), prop: "imageinfo", iiprop: "url|size|extmetadata", iiurlwidth: "1024" }))).query.pages;
      const pages = (Object.values(info) as any[]).filter((p) => p.imageinfo?.[0]).sort((a, b) => titles.indexOf(a.title) - titles.indexOf(b.title));
      const pick = pages.find((p) => { const x = p.imageinfo[0]; return okLic(strip(x.extmetadata?.LicenseShortName?.value)) && x.width >= 1200 && x.height >= 900 && !/portrait|bust|statue|crowd|people|pilgrim|prayer\b/i.test(p.title); });
      if (!pick) throw new Error("ค้นแล้วไม่พบภาพที่ผ่านเงื่อนไข: " + it.search);
      ii = pick.imageinfo[0]; m = ii.extmetadata ?? {}; lic = strip(m.LicenseShortName?.value); it.commons = pick.title;
    }
    if (!okLic(lic)) throw new Error("สัญญาอนุญาตไม่ผ่าน: " + lic);
    await Bun.sleep(12000);
    const jpg = `${RAW}${it.key}.jpg`; let dl = await fetch(ii.thumburl ?? ii.url, { headers: UA }); for (let r = 0; r < 4 && dl.status === 429; r++) { await Bun.sleep(30000 * (r + 1)); dl = await fetch(ii.thumburl ?? ii.url, { headers: UA }); }
    if (!dl.ok) throw new Error("ดาวน์โหลดไม่ได้ " + dl.status); await Bun.write(jpg, await dl.arrayBuffer());
    // ตัดกลางเป็นจัตุรัส 1024 → webp
    const g = (await $`sips -g pixelWidth -g pixelHeight ${jpg}`.text()); const w = Number(/pixelWidth: (\d+)/.exec(g)![1]), h = Number(/pixelHeight: (\d+)/.exec(g)![1]);
    const sq = `${RAW}${it.key}-sq.png`;
    if (w <= h) await $`sips --resampleWidth 1024 ${jpg} --out ${sq}`.quiet(); else await $`sips --resampleHeight 1024 ${jpg} --out ${sq}`.quiet();
    await $`sips --cropToHeightWidth 1024 1024 ${sq}`.quiet();
    await $`cwebp -q 80 -quiet ${sq} -o ${ASSETS}${it.key}.webp`.quiet();

    // ข้อความประวัติ: ไทยก่อน (ผ่าน langlinks) ไม่มีใช้อังกฤษ
    let text: any = null;
    for (const t of it.wiki) {
      const ll = await getJson("https://en.wikipedia.org/w/api.php?" + new URLSearchParams({ action: "query", format: "json", titles: t, prop: "langlinks", lllang: "th", redirects: "1" }));
      const page = Object.values(ll.query?.pages ?? {})[0] as any; if (!page || page.missing !== undefined) continue;
      const thTitle = page.langlinks?.[0]?.["*"]; const sumUrl = (lang: string, title: string) => `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`;
      const cand: Array<[string, string]> = [...(thTitle ? [["th", thTitle] as [string, string]] : []), ["en", page.title]];
      for (const [lang, title] of cand) { const s = await getJson(sumUrl(lang, title)); if (s.extract && s.extract.length > 80) { text = { lang, title: s.title, extract: s.extract, url: s.content_urls?.desktop?.page, license: "CC BY-SA 4.0" }; break; } }
      if (text) break;
    }
    if (!text) throw new Error("ไม่พบข้อความ Wikipedia");
    done[it.key] = { key: it.key, cat: it.cat, title_th: it.title_th, title_en: it.title_en,
      image: { file: it.commons, license: lic, license_url: strip(m.LicenseUrl?.value) || null, author: strip(m.Artist?.value).slice(0, 120), source_url: ii.descriptionurl, orig_size: [ii.width, ii.height] }, text };
    console.log("✅", it.key, "|", lic, "|", text.lang);
  } catch (e) { console.log("❌", it.key, String(e).slice(0, 100)); }
  writeFileSync(OUT_JSON, JSON.stringify({ updated: new Date().toISOString(), items: ALL.map((s: any) => done[s.key]).filter(Boolean) }, null, 1));
}
console.log("เสร็จ:", Object.keys(done).length, "/", SRC.length);
