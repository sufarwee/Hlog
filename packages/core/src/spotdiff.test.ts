import { test, expect } from "bun:test";
import { hitDiff, pickDiffs, spotStars } from "./spotdiff";
const cand = [{ x: 0.2, y: 0.2 }, { x: 0.7, y: 0.3 }, { x: 0.4, y: 0.8 }, { x: 0.85, y: 0.75 }, { x: 0.5, y: 0.5 }, { x: 0.1, y: 0.6 }];
test("pickDiffs: จำนวนถูก ไม่ซ้ำ คงที่ตาม seed และชนิดหลากหลาย", () => {
  const a = pickDiffs(cand, 5, 3), b = pickDiffs(cand, 5, 3);
  expect(a).toEqual(b); expect(a.length).toBe(5); expect(new Set(a.map((d) => `${d.x},${d.y}`)).size).toBe(5); expect(new Set(a.map((d) => d.type)).size).toBeGreaterThanOrEqual(3);
  expect(pickDiffs(cand, 99, 3).length).toBe(cand.length);
});
test("hitDiff: แตะใกล้ = เจอ · ไกล = ไม่เจอ · เจอแล้วไม่นับซ้ำ · เลือกจุดที่ใกล้สุด", () => {
  const d = pickDiffs(cand, 6, 1), first = d[0]!;
  expect(hitDiff(d, new Set(), first.x, first.y)).toBe(first.id);
  expect(hitDiff(d, new Set(), 0.99, 0.01)).toBeNull();
  expect(hitDiff(d, new Set([first.id]), first.x, first.y)).toBeNull();
});
test("spotStars", () => { expect(spotStars(0, 0)).toBe(3); expect(spotStars(2, 0)).toBe(3); expect(spotStars(4, 0)).toBe(2); expect(spotStars(2, 2)).toBe(2); expect(spotStars(3, 2)).toBe(1); expect(spotStars(9, 0)).toBe(1); });
