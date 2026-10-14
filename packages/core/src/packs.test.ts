// รวม pack เข้า embedded.db จริง: ATTACH full + en-sunnah → หะดีษที่เดิมไม่มีในแอปต้องอ่านได้ พร้อมอังกฤษและที่มา
import { test, expect, describe, setDefaultTimeout } from "bun:test";
import { Database } from "bun:sqlite";
import { copyFileSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { tmpdir } from "node:os";
import { createRepo, type Query } from "./repo";
import { installable, mergeAttachedPack, PACKS } from "./packs";

const B = new URL("../../../data/bundles/", import.meta.url).pathname;
const EMB = new URL("../../../apps/mobile/assets/data/embedded-v1.db", import.meta.url).pathname;
const ready = existsSync(EMB) && existsSync(B + "latest.json");

describe("installable", () => {
  test("en-sunnah ต้องมี full ก่อน", () => {
    expect(installable([]).map((p) => p.id)).toEqual(["full"]);
    expect(installable(["full"]).map((p) => p.id)).toEqual(["en-sunnah"]);
    expect(installable(["full", "en-sunnah"])).toEqual([]);
    expect(PACKS.every((p) => p.requires.every((r) => PACKS.some((x) => x.id === r)))).toBe(true);
  });
});

describe.skipIf(!ready)("รวม pack เข้า embedded.db จริง", () => {
  setDefaultTimeout(60_000);   // แตกไฟล์ pack ใหญ่ ใช้เวลาตามความเร็วเครื่อง
  const dir = mkdtempSync(tmpdir() + "/hlog-pack-");
  const main = dir + "/main.db"; copyFileSync(EMB, main);
  const latest = JSON.parse(readFileSync(B + "latest.json", "utf8"));
  const db = new Database(main);
  const exec = async (sql: string) => { db.exec(sql); };
  const rows = async (sql: string) => db.query(sql).all() as any[];
  const q: Query = async (sql, p = []) => db.query(sql).all(...(p as any[])) as any[];
  const before = (db.query("select count(*) c from hadiths").get() as any).c;

  async function install(name: string) {
    const entry = latest.packs.find((p: any) => p.name === name);
    const file = `${dir}/${name}.db`; writeFileSync(file, gunzipSync(readFileSync(B + entry.file)));
    await exec(`ATTACH DATABASE '${file}' AS pack`);
    const done = await mergeAttachedPack(exec, rows);
    await exec("DETACH DATABASE pack");
    return done;
  }
  test("ติดตั้ง full แล้วมีหะดีษครบ 34,842 บท", async () => {
    const done = await install("full");
    expect(before).toBeLessThan(3000);
    expect((db.query("select count(*) c from hadiths").get() as any).c).toBe(34842);
    expect(done.hadiths).toBeGreaterThan(30000);
  });
  test("ติดตั้ง en-sunnah แล้วหะดีษที่เดิมไม่มีในแอป อ่านได้พร้อมอังกฤษ + ที่มา", async () => {
    await install("en-sunnah");
    const [row] = db.query("select hadith_id id from translations where source_id='sunnah-com-en' and hadith_id not in (select hadith_id from translations where source_id in ('hadeethenc','islamhouse-nawawi40-th')) limit 1").all() as any[];
    const en = createRepo(q, { lang: "en", location: "main" });
    const h = (await en.getHadith(row.id))!;
    expect(h.textAr.length).toBeGreaterThan(10);
    expect(h.en?.text.length).toBeGreaterThan(10);
    expect(h.sources.en?.id).toBe("sunnah-com-en");
    expect(h.sources.ar.id).toBe("fawazahmed0");
  });
  test("ค้นหาอังกฤษเจอบทใหม่ + ติดตั้งซ้ำไม่พังและไม่ซ้ำ", async () => {
    const n1 = (db.query("select count(*) c from translations").get() as any).c;
    await install("en-sunnah");
    expect((db.query("select count(*) c from translations").get() as any).c).toBe(n1);
    expect((db.query("select count(*) c from search where lang='en' and body match 'intentions'").get() as any).c).toBeGreaterThan(5);
  });
});
