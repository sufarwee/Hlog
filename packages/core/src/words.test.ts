import { test, expect, describe } from "bun:test";
import { hintKeywords, lookupForm, makeUuid, sliceWords, tokenize, translateUrl, wordCount } from "./words";

describe("tokenize", () => {
  const t = tokenize(`The strong man's "intentions" — well-known!`);
  test("แยกคำ/เครื่องหมายแล้วต่อกลับได้เท่าเดิม", () => { expect(t.map((x) => x.text).join("")).toBe(`The strong man's "intentions" — well-known!`); });
  test("นับเฉพาะคำ และคำที่มี ' และ - ถือเป็นคำเดียว", () => {
    expect(wordCount(t)).toBe(5); expect(t.filter((x) => x.word).map((x) => x.text)).toEqual(["The", "strong", "man's", "intentions", "well-known"]);
  });
  test("อักษรมีเครื่องหมาย (ʿAbdullāh) เป็นคำเดียว", () => { expect(tokenize("ʿAbdullāh ibn ʿUmar").filter((x) => x.word).length).toBe(3); });
  test("sliceWords ได้วลีรวมช่องว่าง ไม่ว่าลำดับเลือกกลับด้าน", () => {
    expect(sliceWords(t, 1, 2)).toBe("strong man's"); expect(sliceWords(t, 2, 1)).toBe("strong man's"); expect(sliceWords(t, 0, 99)).toBe("");
  });
  test("ข้อความว่าง", () => { expect(tokenize("")).toEqual([]); });
});
describe("lookup", () => {
  test("ตัดเครื่องหมายและ 's", () => { expect(lookupForm(`"Allah's,`)).toBe("Allah"); expect(lookupForm("man's")).toBe("man"); });
  test("ลิงก์เข้ารหัส URL", () => { expect(translateUrl("strong man")).toBe("https://translate.google.com/?sl=en&tl=th&text=strong%20man&op=translate"); });
});
describe("hintKeywords", () => {
  const en = "Abu Hurayrah reported: The Messenger of Allah said, The strong man is not the one who can overpower others; rather, the strong man is the one who controls himself when he is angry.";
  test("เลือกคำยาก/ไม่ทั่วไป 3 คำ เรียงตามที่ปรากฏ", () => {
    const k = hintKeywords(en); expect(k.length).toBe(3); expect(k).toContain("overpower"); expect(k).toContain("controls");
    expect(en.toLowerCase().indexOf(k[0]!)).toBeLessThan(en.toLowerCase().indexOf(k[2]!));
  });
  test("ไม่เอาชื่อผู้รายงาน/คำนำ (Hurayrah, Messenger) มาเป็นคำใบ้", () => {
    const k = hintKeywords(en); expect(k).not.toContain("hurayrah"); expect(k).not.toContain("messenger");
    const k2 = hintKeywords(`‘Ā’ishah (may Allah be pleased with her) reported: The Messenger of Allah (may Allah's peace and blessings be upon him) said: "The proficient reciter of the Qur’an will be with the noble and obedient angel-scribes."`);
    expect(k2.some((w) => ["proficient", "reciter", "obedient", "angel-scribes", "noble"].includes(w))).toBe(true); expect(k2).not.toContain("ishah");
  });
  test("ไม่มีคำสำคัญ → ว่าง ไม่พัง", () => { expect(hintKeywords("It is so.")).toEqual([]); });
});
test("makeUuid: รูปแบบ v4 และไม่ซ้ำ แม้ไม่มี crypto", () => {
  const g = globalThis as any, saved = g.crypto;
  try { Object.defineProperty(g, "crypto", { value: undefined, configurable: true });
    const a = makeUuid(), b = makeUuid(); expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/); expect(a).not.toBe(b);
  } finally { Object.defineProperty(g, "crypto", { value: saved, configurable: true }); }
});
