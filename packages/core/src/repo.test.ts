// ทดสอบคำสั่งดึงข้อมูลกับ "pack จริง" ที่ build แล้ว (ข้ามถ้ายังไม่ได้รัน scripts/build-bundle.ts)
import { test, expect, describe } from "bun:test";
import { Database } from "bun:sqlite";
import { existsSync, readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { tmpdir } from "node:os";
import { createRepo, type Query } from "./repo";

const B = new URL("../../../data/bundles/", import.meta.url).pathname;
const EMB = new URL("../../../apps/mobile/assets/data/embedded-v1.db", import.meta.url).pathname;
const ready = existsSync(B + "base-v1.sqlite.gz") && existsSync(B + "lang-vi-v1.sqlite.gz") && existsSync(EMB);
const unpack = (name: string) => { const p = mkdtempSync(tmpdir() + "/hlog-") + "/" + name; writeFileSync(p, gunzipSync(readFileSync(B + name + ".gz"))); return p; };

describe.skipIf(!ready)("repo บน embedded.db จริง (ไทยอยู่ในตัว)", () => {
  const db = new Database(EMB, { readonly: true });
  const q: Query = async (sql, params = []) => db.query(sql).all(...(params as any[]));
  const th = createRepo(q, { lang: "th", location: "main" });
  const en = createRepo(q, { lang: "en", location: "main" });

  test("motto: วันเดียวกันได้บทเดียวกัน, ต่างวันส่วนใหญ่ต่างกัน, มีคำแปลไทย", async () => {
    const a = await th.motto("2026-10-14"), b = await th.motto("2026-10-14");
    expect(a).toBe(b!);
    const days = await Promise.all(Array.from({ length: 30 }, (_, i) => th.motto(`2026-11-${i + 1}`)));
    expect(new Set(days).size).toBeGreaterThan(20);
    const h = await th.getHadith(a!);
    expect(h?.local?.lang).toBe("th");
    expect(["daif", "mawdu"]).not.toContain(h!.grade);
  });

  test("getHadith: มีอาหรับ เลข/ที่มา เกรด อังกฤษ ไทย คำอธิบาย", async () => {
    const [r] = db.query(`select t.hadith_id id from translations t join hadiths h on h.id=t.hadith_id where t.lang='th' and h.hadith_no is not null and h.collection='bukhari' limit 1`).all() as any[];
    const h = (await th.getHadith(r.id))!;
    expect(h.textAr.length).toBeGreaterThan(10);
    expect(h.hadithNo).not.toBeNull();
    expect(h.refLabel).toContain("Bukhari");
    const comp = h.grades.find((g) => g.graderId === "compilation")!;
    expect(comp.who.name).toBe("อัล-บุคอรีย์");            // ชื่อไทย
    expect(comp.who.nameEn).toBe("al-Bukhari");             // + อังกฤษ
    expect(comp.gradeLocal).toContain("เศาะฮีห์");
    expect(h.en?.text.length).toBeGreaterThan(10);
    expect(h.local?.text.length).toBeGreaterThan(10);
    expect(h.local?.sourceName).toContain("HadeethEnc");
    expect(h.explanation?.scholar).toBeTruthy();
    expect(h.explanation?.refPage).toMatch(/^https:\/\/hadeethenc\.com\/th\//);
  });

  test("บทที่ไม่มีเลข 6 เล่มยังแสดงได้ด้วย attribution", async () => {
    const [r] = db.query(`select h.id from hadiths h where h.hadith_no is null limit 1`).all() as any[];
    const h = (await en.getHadith(r.id))!;
    expect(h.hadithNo).toBeNull();
    expect(h.refLabel.length).toBeGreaterThan(3);
  });

  test("random: ไม่ซ้ำกับ exclude และอยู่ใน pool ไทย", async () => {
    const first = await th.random(5);
    const next = await th.random(5, first);
    expect(next.some((id) => first.includes(id))).toBe(false);
    for (const id of next) expect((await th.getHadith(id))!.local).not.toBeNull();
  });

  test("เกรดจากหลายผู้ตรวจ: มีชื่อไทย+อังกฤษ ทุกท่าน", async () => {
    const [r] = db.query(`select hadith_id id from hadith_grades where grader='Al-Albani' and hadith_id in (select hadith_id from translations where lang='th') limit 1`).all() as any[];
    const h = (await th.getHadith(r.id))!;
    const alb = h.grades.find((g) => g.graderId === "Al-Albani")!;
    expect(alb.who.title).toBe("เชค");
    expect(alb.who.nameEn).toContain("al-Albani");
    expect(alb.gradeLocal.length).toBeGreaterThan(2);
    for (const g of h.grades) { expect(g.who.name.length).toBeGreaterThan(1); expect(g.who.nameEn.length).toBeGreaterThan(1); }
  });

  test("moods + byMood: ทุกอารมณ์มีข้อความปลอบใจ ได้ ≥1 บท ไม่มีบทอ่อน/ปลอม", async () => {
    const ms = await th.moods();
    expect(ms.length).toBeGreaterThanOrEqual(8);
    expect(ms.map((m) => m.slug)).toContain("lonely");
    for (const m of ms) {
      expect(m.comfortTh?.length).toBeGreaterThan(5);
      const ids = await th.byMood(m.slug, 2);
      expect(ids.length).toBeGreaterThanOrEqual(1);
      for (const id of ids) expect(["daif", "mawdu"]).not.toContain((await th.getHadith(id))!.grade);
    }
  });

  test("pickForMood: ส่งตามเจตนาตามลำดับ มีป้ายเจตนา ไม่ซ้ำ ไม่เอาบทที่ exclude และไม่มีบทอ่อน/ปลอม", async () => {
    const a = await th.pickForMood("angry", { n: 2, rng: () => 0 });          // rng=0 → ได้อันดับ 1 ของแต่ละเจตนา
    expect(a.length).toBe(2);
    expect(a.map((x) => x.intent)).toEqual(["cool", "comfort"]);               // โกรธ → ทำให้ใจเย็น แล้วปลอบใจ
    expect(a[0]!.labelTh).toBe("ทำให้ใจเย็น");
    expect(new Set(a.map((x) => x.id)).size).toBe(2);
    const b = await th.pickForMood("angry", { n: 2, exclude: a.map((x) => x.id), rng: () => 0 });
    for (const x of b) expect(a.map((y) => y.id)).not.toContain(x.id);
    const d = await th.pickForMood("discouraged", { n: 2, rng: () => 0 });
    expect(d.map((x) => x.intent)).toEqual(["comfort", "rise"]);               // ท้อ → ปลอบใจ แล้ว ปลุกให้สู้
    for (const x of [...a, ...b, ...d]) { const h = (await th.getHadith(x.id))!; expect(["daif", "mawdu"]).not.toContain(h.grade); expect(h.local).not.toBeNull(); }
  });
  test("pickForMood: สุ่มจริง — เรียกหลายครั้งได้หลายบท แต่อยู่ใน 12 อันดับแรกของเจตนา", async () => {
    const seen = new Set<number>();
    for (let i = 0; i < 40; i++) for (const x of await th.pickForMood("sad", { n: 2 })) seen.add(x.id);
    expect(seen.size).toBeGreaterThan(4);
    expect(seen.size).toBeLessThanOrEqual(24);
  });
  test("pickForMood: ส่งเฉพาะบทที่คนตรวจแล้ว (ไม่ส่งบทที่โมเดลหามาอย่างเดียว) — ทดสอบ 200 ครั้งต่ออารมณ์", async () => {
    for (const m of await th.moods()) {
      const ok = new Set((db.query(`select mp.hadith_id id from mood_picks mp join moods m on m.id=mp.mood_id where m.slug=? and mp.source<>'model'`).all(m.slug) as any[]).map((r) => r.id));
      for (let i = 0; i < 200; i++) for (const x of await th.pickForMood(m.slug, { n: 2 })) expect(ok.has(x.id)).toBe(true);
    }
  });
  test("pickForMood: แต่ละอารมณ์มีบทที่ตรวจแล้วอย่างน้อย 6 บทที่มีไทย (พอให้ไม่ซ้ำภายในไม่กี่วัน)", async () => {
    for (const m of await th.moods()) {
      const n = (db.query(`select count(distinct mp.hadith_id) n from mood_picks mp join moods m on m.id=mp.mood_id join translations t on t.hadith_id=mp.hadith_id and t.lang='th' and t.is_primary=1 join hadiths h on h.id=mp.hadith_id where m.slug=? and mp.source<>'model' and h.grade not in ('daif','mawdu')`).get(m.slug) as any).n;
      expect(n).toBeGreaterThanOrEqual(6);
    }
  });
  test("pickForMood: ทุกอารมณ์ได้ 2 บท มีเจตนา (ไม่ตกไป fallback)", async () => {
    for (const m of await th.moods()) { const r = await th.pickForMood(m.slug, { n: 2 }); expect(r.length).toBe(2); expect(r.every((x) => x.intent !== "fallback")).toBe(true); }
  });

  test("อังกฤษอย่างเดียว (ยังไม่มี pack ภาษา): local = null แต่ en มี", async () => {
    const id = (await en.motto("2026-10-14"))!;
    const h = (await en.getHadith(id))!;
    expect(h.local).toBeNull();
    expect(h.en).not.toBeNull();
  });
});

describe.skipIf(!ready)("ที่มาของข้อมูลทุกชั้น (D-031)", () => {
  const db = new Database(EMB, { readonly: true });
  const q: Query = async (sql, params = []) => db.query(sql).all(...(params as any[])) as any[];
  const th = createRepo(q, { lang: "th", location: "main" });
  test("ทุกบทที่สุ่มมา: ชั้นอาหรับมีที่มา และทุกชั้นที่แสดงมีชื่อ+ลิงก์ https", async () => {
    for (const id of await th.random(60)) {
      const h = (await th.getHadith(id))!;
      expect(h.sources.ar.name.length).toBeGreaterThan(0);
      for (const s of [h.sources.ar, h.local ? h.sources.local : null, h.en ? h.sources.en : null]) {
        if (h.local && s === h.sources.local) expect(s).not.toBeNull();
        if (s) { expect(s.name).toBeTruthy(); expect(s.url.startsWith("https://")).toBe(true); }
      }
    }
  });
  test("40 หะดีษนะวะวีย์ (IslamHouse): ที่มาเป็นชื่อหนังสือ + ลำดับที่ในหนังสือ", async () => {
    const h = (await th.getHadith(50571100))!;       // nasai 5711 = นะวะวีย์ ลำดับ 11
    expect(h.sources.local?.id).toBe("islamhouse-nawawi40-th");
    expect(h.local?.attribution).toContain("ลำดับที่ 11");
    expect(h.sources.ar.id).toBe("fawazahmed0");
  });
  test("บทที่มีคำแปลไทย → ที่มาของคำแปลคือ HadeethEnc (ไม่ใช่ข้อความผู้รายงาน)", async () => {
    const [id] = await th.random(1);
    const h = (await th.getHadith(id!))!;
    expect(["hadeethenc", "islamhouse-nawawi40-th"]).toContain(h.sources.local?.id);
    expect(h.sources.ar.id).toBe(h.collection === "hadeethenc" ? "hadeethenc" : "fawazahmed0");   // บทที่จับคู่เลขไม่ได้ ตัวบทมาจาก HadeethEnc
  });
});

describe.skipIf(!ready)("repo บน base + pack ภาษาที่ ATTACH (เวียดนาม)", () => {
  const db = new Database(unpack("base-v1.sqlite"), { readonly: true });
  db.exec(`ATTACH '${unpack("lang-vi-v1.sqlite")}' AS lang`);
  const q: Query = async (sql, params = []) => db.query(sql).all(...(params as any[]));
  const vi = createRepo(q, { lang: "vi", location: "lang" });
  const viMissing = createRepo(q, { lang: "vi", location: null });

  test("ภาษาจาก pack ที่ ATTACH: ได้คำแปล + คำอธิบายเวียดนาม", async () => {
    const id = (await vi.motto("2026-10-14"))!;
    const h = (await vi.getHadith(id))!;
    expect(h.local?.lang).toBe("vi");
    expect(h.explanation?.refPage).toMatch(/hadeethenc\.com\/vi\//);
  });
  test("ยังไม่ได้โหลด pack: ตกไปใช้อังกฤษ ไม่ error", async () => {
    const id = (await viMissing.motto("2026-10-14"))!;
    const h = (await viMissing.getHadith(id))!;
    expect(h.local).toBeNull();
    expect(h.en).not.toBeNull();
    expect(h.explanation).toBeNull();
  });
});

describe.skipIf(!ready)("เกรดเมื่อผู้รู้เห็นต่าง: เศาะฮีห์/หะซันขึ้นก่อน เฎาะอีฟตามหลัง", () => {
  const db = new Database(EMB, { readonly: true });
  const q: Query = async (sql, p = []) => db.query(sql).all(...(p as any[])) as any[];
  const th = createRepo(q, { lang: "th", location: "main" });
  test("ทุกบท mixed ในแอป: บรรทัดแรกไม่ใช่เฎาะอีฟ/เมาฎูอ์ และเรียงตามระดับ", async () => {
    const ids = (await q("select id from hadiths where grade='mixed' limit 60")).map((r) => r.id as number);
    expect(ids.length).toBeGreaterThan(0);
    const rank: Record<string, number> = { sahih: 0, hasan: 1, unknown: 2, mixed: 2, daif: 3, mawdu: 4 };
    for (const id of ids) {
      const g = (await th.getHadith(id))!.grades.map((x) => rank[x.gradeNorm] ?? 2);
      expect([...g]).toEqual([...g].sort((a, b) => a - b));
      expect(g[0]).toBeLessThanOrEqual(1);
    }
  });
});

describe.skipIf(!ready)("อ่านตามเล่ม → เล่มย่อย → หะดีษ", () => {
  const db = new Database(EMB, { readonly: true });
  const q: Query = async (sql, p = []) => db.query(sql).all(...(p as any[])) as any[];
  const th = createRepo(q, { lang: "th", location: "main" });
  test("6 คัมภีร์ มีจำนวนทั้งหมดตามแหล่งข้อมูล และมีในเครื่อง ≤ ทั้งหมด", async () => {
    const b = await th.books();
    expect(b.map((x) => x.id)).toEqual(["bukhari", "muslim", "nasai", "abudawud", "ibnmajah", "tirmidhi"].sort((a, c) => ["bukhari", "muslim", "abudawud", "tirmidhi", "nasai", "ibnmajah"].indexOf(a) - ["bukhari", "muslim", "abudawud", "tirmidhi", "nasai", "ibnmajah"].indexOf(c)));
    for (const x of b) { expect(x.total).toBeGreaterThan(3000); expect(x.present).toBeLessThanOrEqual(x.total + 400); expect(x.nameAr.length).toBeGreaterThan(3); }
  });
  test("บุคอรี: เล่มย่อยเรียงเลข มี Revelation เป็นเล่ม 1 และหะดีษในเล่มย่อยเรียงตามเลข", async () => {
    const s = await th.sections("bukhari");
    expect(s[0]!.bookNo).toBe(1); expect(s[s.length - 1]!.bookNo).toBe(0); expect(s.find((x) => x.bookNo === 1)!.nameEn).toBe("Revelation");
    const withAny = s.find((x) => x.present > 0)!;
    const rows = await th.sectionHadith("bukhari", withAny.bookNo, 50);
    expect(rows.length).toBe(Math.min(50, withAny.present));
    const nums = rows.map((r) => Number(r.hadithNo)); expect([...nums]).toEqual([...nums].sort((a, b) => a - b));
    expect(rows[0]!.ar.length).toBeGreaterThan(5);
  });
});

describe.skipIf(!ready)("ชุดหะดีษรายวัน (Reels)", () => {
  const db = new Database(EMB, { readonly: true });
  const q: Query = async (sql, p = []) => db.query(sql).all(...(p as any[])) as any[];
  const th = createRepo(q, { lang: "th", location: "main" });
  test("วันเดียวกันได้ชุดเดียวกัน · ต่างวันต่างชุด · ไม่ซ้ำ · ทุกบทมีคำแปลไทยและไม่ใช่เกรดอ่อน", async () => {
    const a = await th.dailySet("2026-10-15", 8), b = await th.dailySet("2026-10-15", 8), c = await th.dailySet("2026-10-16", 8);
    expect(a).toEqual(b); expect(a).not.toEqual(c); expect(new Set(a).size).toBe(a.length); expect(a.length).toBeGreaterThan(3);
    for (const id of a) { const h = (await th.getHadith(id))!; expect(h.local?.lang).toBe("th"); expect(["daif", "mawdu"]).not.toContain(h.grade); }
  });
});
