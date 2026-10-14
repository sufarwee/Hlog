// กฎความเหมาะสมของข้อความ/ไอคอนในแอปศาสนา (D-026) — มีเรื่องอ่อนไหว ต้องตรวจด้วยโค้ด ไม่พึ่งความจำ
import { test, expect } from "bun:test";
import { readFileSync } from "node:fs";
import { gradeTextTh } from "./grades";

const seed = (f: string) => JSON.parse(readFileSync(new URL(`../../../data/seed/${f}`, import.meta.url), "utf8"));
const ARABIC = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/;

test("ไอคอนอารมณ์: ห้ามรูปมือ/ท่าทางคน/ร่างกาย/กอด/ไหว้ และห้ามอีโมจิประกอบ (ZWJ) ที่แสดงไม่ได้บน Android เก่า", () => {
  const banned = new Set(["🫂", "🙏", "🤲", "🛐", "❤️", "💋", "🔥", "💀", "☠️"]);
  for (const m of seed("moods.json").moods) {
    expect(banned.has(m.emoji)).toBe(false);
    expect(/\p{Emoji_Modifier_Base}/u.test(m.emoji)).toBe(false);   // มือ/คน/ส่วนร่างกาย ทั้งหมดอยู่ในกลุ่มนี้
    expect(m.emoji.includes("‍")).toBe(false);
    expect([...m.emoji.replace(/️/g, "")].length).toBe(1);     // อีโมจิตัวเดียว
  }
});
test("ไอคอนอารมณ์ไม่ซ้ำกัน", () => {
  const e = seed("moods.json").moods.map((m: any) => m.emoji);
  expect(new Set(e).size).toBe(e.length);
});
test("ชื่อ/ข้อความปลอบใจ (ไทย/อังกฤษ) ไม่มีอักษรอาหรับปน — อาหรับต้องอยู่บล็อกของมันเอง", () => {
  for (const m of seed("moods.json").moods) for (const k of ["th", "en", "comfort_th", "comfort_en"]) expect(ARABIC.test(m[k])).toBe(false);
  for (const g of seed("graders.json").graders) for (const k of ["title_th", "title_en", "name_th", "name_en"]) expect(ARABIC.test(g[k] ?? "")).toBe(false);
});
test("เกรดแบบข้อความที่แสดงในบรรทัดไทย ไม่มีอาหรับปน", () => {
  for (const raw of ["صحيح", "حسن لغيره", "إسناده حسن", "Sahih", "Da'if Jiddan", "قال النووي: حديث حسن"]) expect(ARABIC.test(gradeTextTh(raw))).toBe(false);
});

// ---- ความปลอดภัยของ "หะดีษตามอารมณ์": คนกำลังเปราะบาง ห้ามส่งบทเกี่ยวกับการฆ่าตัวตาย/ทัณฑ์/คำสาป ----
import { Database } from "bun:sqlite";
import { existsSync } from "node:fs";
const MASTER = new URL("../../../data/master.sqlite", import.meta.url).pathname;
test.skipIf(!existsSync(MASTER))("ทุกบทที่ส่งให้ผู้ใช้ (owner/seed/vetted) ไม่อยู่ใน never_serve และไม่มีคำอันตรายในชื่อเรื่อง/ข้อคิด/คำแปล", () => {
  const nv = seed("moods.json").never_serve; const re = new RegExp(nv.keywords_en, "i");
  const db = new Database(MASTER, { readonly: true });
  const rows = db.query(`select distinct mp.hadith_id id, coalesce(en.title,'') || ' ' || coalesce(en.text,'') body from mood_picks mp
    join translations en on en.hadith_id = mp.hadith_id and en.lang = 'en' and en.is_primary = 1 where mp.source <> 'model'`).all() as any[];
  expect(rows.length).toBeGreaterThan(20);
  const bad = rows.filter((r) => nv.ids.includes(r.id) || re.test(r.body)).map((r) => r.id);
  expect(bad).toEqual([]);
});
