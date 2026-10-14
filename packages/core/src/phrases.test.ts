import { test, expect, describe } from "bun:test";
import { chunkPhrases, introCount } from "./phrases";

describe("chunkPhrases", () => {
  const en = `Abu Hurayrah (may Allah be pleased with him) reported: The Messenger of Allah said, "The strong man is not the one who can overpower others; rather, the strong man is the one who controls himself when he is angry."`;
  test("อังกฤษ: ได้หลายวลี สั้น ไม่ยาวเกิน 9 คำ และต่อกลับครบทุกคำ", () => {
    const p = chunkPhrases(en, "en");
    expect(p.length).toBeGreaterThanOrEqual(4);
    for (const x of p) expect(x.split(/\s+/).length).toBeLessThanOrEqual(9);
    const norm = (s: string) => s.replace(/[^\p{L}\p{N}]+/gu, " ").trim().toLowerCase();
    expect(norm(p.join(" "))).toBe(norm(en));
  });
  test("วลีสั้นมากถูกรวมกับวลีถัดไป", () => { expect(chunkPhrases("He said: be patient.", "en").every((x) => x.length >= 10)).toBe(true); });
  test("ไทย: แบ่งตามเครื่องหมายและช่องว่าง ไม่เกินความยาวที่อ่านสบาย", () => {
    const th = `จากอบูฮุรัยเราะฮ์ เราะฎิยัลลอฮุอันฮุ กล่าวว่า: ท่านเราะซูลุลลอฮ์ กล่าวว่า "ผู้ที่แข็งแกร่งไม่ใช่ผู้ที่ล้มคนอื่นได้ แต่ผู้ที่แข็งแกร่งคือผู้ที่ควบคุมตัวเองได้ในยามโกรธ"`;
    const p = chunkPhrases(th, "th");
    expect(p.length).toBeGreaterThanOrEqual(3);
    for (const x of p) expect(x.length).toBeLessThanOrEqual(70);
  });
  test("ข้อความว่าง/ไม่มีวรรคตอน", () => { expect(chunkPhrases("", "en")).toEqual([]); expect(chunkPhrases("Patience", "en")).toEqual(["Patience"]); });
});

describe("introCount", () => {
  test("อังกฤษ: ส่วนนำ 2 วลี (… reported: / … said:)", () => {
    const p = chunkPhrases(`Abu Hurayrah (may Allah be pleased with him) reported: The Messenger of Allah (may Allah's peace and blessings be upon him) said: "The strong man is not the one who can overpower others; rather, the strong man is the one who controls himself when he is angry."`, "en");
    expect(introCount(p)).toBe(2); expect(p[2]!).toMatch(/strong man/);
  });
  test("ไทย: ส่วนนำจนถึง 'กล่าวว่า :' และไม่กินตัวบท", () => {
    const p = chunkPhrases(`จากอบูฮุรัยเราะฮ์ เราะฎิยัลลอฮุอันฮุ กล่าวว่า ท่านเราะซูลุลลอฮ์ ศ็อลลัลลอฮุอะลัยฮิวะสัลลัม กล่าวว่า : "ผู้ที่แข็งแกร่งไม่ใช่ด้วยการล้มผู้อื่น แต่ผู้ที่แข็งแกร่งที่แท้จริงคือผู้ที่ควบคุมตัวเองได้ในยามโกรธ"`, "th");
    const n = introCount(p); expect(n).toBeGreaterThanOrEqual(2); expect(p[n]!).toContain("แข็งแกร่ง");
  });
  test("ไม่มีส่วนนำ → 0 · ไม่เกินวลีสุดท้าย", () => { expect(introCount(["Patience is light."])).toBe(0); expect(introCount(["He said:", "Be patient."])).toBe(1); });
});
