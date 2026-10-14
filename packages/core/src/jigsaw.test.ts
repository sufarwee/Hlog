import { test, expect, describe } from "bun:test";
import { buildJigsaw, scatter, snaps } from "./jigsaw";

describe("buildJigsaw", () => {
  const P = buildJigsaw(4, 11);
  test("จำนวนชิ้น = grid² และผลคงที่ตาม seed", () => { expect(P.length).toBe(16); expect(buildJigsaw(4, 11).map((p) => p.path)).toEqual(P.map((p) => p.path)); expect(buildJigsaw(4, 12).map((p) => p.path)).not.toEqual(P.map((p) => p.path)); });
  test("ขอบนอกสุดของกระดานเป็นขอบตรง", () => {
    for (const p of P) { const [t, r, b, l] = p.tabs; if (p.row === 0) expect(t).toBe(0); if (p.col === 3) expect(r).toBe(0); if (p.row === 3) expect(b).toBe(0); if (p.col === 0) expect(l).toBe(0); }
  });
  test("ขอบร่วมของชิ้นข้างเคียงประกบกัน: ชิ้นหนึ่งนูน อีกชิ้นเว้า (ผลรวม 0) ทุกขอบใน", () => {
    const at = (i: number, j: number) => P[i * 4 + j]!;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      if (j < 3) expect(at(i, j).tabs[1] + at(i, j + 1).tabs[3]).toBe(0), expect(at(i, j).tabs[1]).not.toBe(0);
      if (i < 3) expect(at(i, j).tabs[2] + at(i + 1, j).tabs[0]).toBe(0), expect(at(i, j).tabs[2]).not.toBe(0);
    }
  });
  test("path ปิดรูป, มี 'A' (ส่วนโค้งหัวปุ่ม) เท่ากับจำนวนขอบที่ไม่ตรง, ไม่มี NaN", () => {
    for (const p of P) { expect(p.path.endsWith("Z")).toBe(true); expect(p.path).not.toContain("NaN"); expect((p.path.match(/ A /g) ?? []).length).toBe(p.tabs.filter((x) => x !== 0).length); }
  });
  test("กรอบชิ้น (box) ครอบเซลล์เดิมพร้อมที่ว่างให้ปุ่ม และอยู่ในพิกัดที่สมเหตุผล", () => {
    for (const p of P) { expect(p.box.x).toBeLessThan(p.home.x); expect(p.box.x + p.box.w).toBeGreaterThan(p.home.x + 0.25); expect(p.box.w).toBeCloseTo(0.25 * 1.48, 2); }
  });
  test("scatter คงที่ · snaps ระยะใกล้ล็อก ไกลไม่ล็อก", () => {
    expect(scatter(5, 3)).toEqual(scatter(5, 3)); const h = { x: 0.5, y: 0.5 };
    expect(snaps(0.51, 0.49, h, 4)).toBe(true); expect(snaps(0.7, 0.5, h, 4)).toBe(false);
  });
});

import { jigsawStars } from "./jigsaw";
test("jigsawStars ตามเวลาต่อชิ้น", () => { expect(jigsawStars(100, 16)).toBe(3); expect(jigsawStars(200, 16)).toBe(2); expect(jigsawStars(600, 16)).toBe(1); });
