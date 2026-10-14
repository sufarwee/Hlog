import { test, expect, describe } from "bun:test";
import { Database } from "bun:sqlite";
import { existsSync } from "node:fs";
import { buildQuestions, questionScore, quizResult, type QuizPool } from "./quiz";
import { createRepo, type Query } from "./repo";

const seeded = (seed: number) => () => (seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32;
const mk = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const fake: QuizPool = {
  topics: mk(30).map((i) => ({ hadithId: i, text: `ข้อความ ${i}`, textAr: "نص", topicId: i % 6, topicName: `หมวด ${i % 6}`, refLabel: `Ref ${i}` })),
  collections: mk(30).map((i) => ({ hadithId: i, text: `ข้อความ ${i}`, textAr: "نص", collection: ["bukhari", "muslim", "abudawud"][i % 3]!, collectionName: ["บุคอรีย์", "มุสลิม", "อบูดาวูด"][i % 3]!, refLabel: `Ref ${i}` })),
  numbers: mk(30).map((i) => ({ hadithId: i, text: null, textAr: "نص", collection: "bukhari", collectionName: "บุคอรีย์", no: i * 40, maxNo: 7563, refLabel: `Ref ${i}` })),
  allTopics: mk(6).map((i) => ({ id: i % 6, name: `หมวด ${i % 6}` })),
  allCollections: [{ id: "bukhari", name: "บุคอรีย์" }, { id: "muslim", name: "มุสลิม" }, { id: "abudawud", name: "อบูดาวูด" }, { id: "tirmidhi", name: "ติรมีซีย์" }],
};

describe("buildQuestions (ข้อมูลจำลอง)", () => {
  for (const level of ["easy", "medium", "hard"] as const) test(`${level}: 10 ข้อ ไม่ซ้ำบท 4 ตัวเลือกไม่ซ้ำ เฉลยอยู่ในตัวเลือก มีคำใบ้ 3 ขั้น`, () => {
    for (let s = 1; s <= 25; s++) {
      const qs = buildQuestions(level, fake, 10, seeded(s));
      expect(qs.length).toBe(10);
      expect(new Set(qs.map((q) => q.hadithId)).size).toBe(10);
      for (const q of qs) {
        expect(q.options.length).toBe(4); expect(new Set(q.options).size).toBe(4);
        expect(q.options[q.correct]).toBeTruthy(); expect(q.hints.length).toBe(3);
      }
    }
  });
  test("hard: ตัวเลือกเลขอยู่ในช่วงที่มีจริง (1..max) และเฉลยถูกต้อง", () => {
    for (let s = 1; s <= 25; s++) for (const q of buildQuestions("hard", { ...fake, numbers: [{ hadithId: 1, text: null, textAr: "ن", collection: "bukhari", collectionName: "บุคอรีย์", no: 3, maxNo: 7563, refLabel: "r" }] }, 1, seeded(s))) {
      for (const o of q.options) { expect(+o).toBeGreaterThanOrEqual(1); expect(+o).toBeLessThanOrEqual(7563); }
      expect(q.options[q.correct]).toBe("3");
    }
  });
  test("ข้อมูลไม่พอ → ได้น้อยกว่าที่ขอ แต่ไม่ error/ไม่วนไม่จบ", () => {
    expect(buildQuestions("easy", { ...fake, allTopics: fake.allTopics.slice(0, 2) }, 10, seeded(1))).toEqual([]);
    expect(buildQuestions("medium", { ...fake, collections: fake.collections.slice(0, 3) }, 10, seeded(1)).length).toBe(3);
  });
  test("คะแนน: ถูก 10, ใช้คำใบ้ −3/ขั้น (ต่ำสุด 1), ผิด 0 · ดาวตามสัดส่วน", () => {
    expect(questionScore({ correct: true, hintsUsed: 0 })).toBe(10); expect(questionScore({ correct: true, hintsUsed: 2 })).toBe(4);
    expect(questionScore({ correct: true, hintsUsed: 3 })).toBe(1); expect(questionScore({ correct: false, hintsUsed: 0 })).toBe(0);
    expect(quizResult(Array(10).fill({ correct: true, hintsUsed: 0 }))).toMatchObject({ score: 100, max: 100, stars: 3 });
    expect(quizResult([...Array(6).fill({ correct: true, hintsUsed: 0 }), ...Array(4).fill({ correct: false, hintsUsed: 0 })]).stars).toBe(2);
  });
});

const EMB = new URL("../../../apps/mobile/assets/data/embedded-v1.db", import.meta.url).pathname;
describe.skipIf(!existsSync(EMB))("quizPool บนข้อมูลจริง (embedded.db)", () => {
  const db = new Database(EMB, { readonly: true });
  const q: Query = async (sql, params = []) => db.query(sql).all(...(params as any[]));
  const th = createRepo(q, { lang: "th", location: "main" });
  test("มีโจทย์ครบ 3 ระดับ และเฉลยตรงกับข้อมูลจริงทุกข้อ", async () => {
    const pool = await th.quizPool();
    expect(pool.topics.length).toBeGreaterThan(50); expect(pool.collections.length).toBeGreaterThan(300); expect(pool.numbers.length).toBeGreaterThan(300);
    expect(pool.allTopics.length).toBeGreaterThanOrEqual(6);
    for (const level of ["easy", "medium", "hard"] as const) {
      const qs = buildQuestions(level, pool, 10, seeded(9)); expect(qs.length).toBe(10);
      for (const x of qs) {
        const h = db.query("select collection, hadith_no, grade from hadiths where id=?").get(x.hadithId) as any;
        expect(["daif", "mawdu"]).not.toContain(h.grade);                                  // ไม่เอาบทอ่อน/ปลอมมาเป็นโจทย์
        if (level === "hard") expect(x.options[x.correct]).toBe(String(h.hadith_no));      // เฉลยเลข = เลขจริงในฐานข้อมูล
        if (level === "medium") expect(x.refLabel.toLowerCase()).toContain(h.collection === "tirmidhi" ? "tirmidhi" : h.collection === "bukhari" ? "bukhari" : h.collection === "muslim" ? "muslim" : h.collection === "abudawud" ? "dawud" : h.collection === "nasai" ? "nasa" : "majah");
      }
    }
  });
  test("โจทย์ภาษาไทยไม่มีอาหรับปนในข้อความไทย (อาหรับอยู่ใน promptAr) และชื่อหมวดเป็นไทย", async () => {
    const pool = await th.quizPool();
    for (const x of buildQuestions("easy", pool, 10, seeded(3))) {
      expect(/[؀-ۿ]/.test(x.question + x.options.join(" "))).toBe(false);
      expect(x.options.every((o) => /[฀-๿]/.test(o))).toBe(true);
    }
  });
});
