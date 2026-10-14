import { test, expect } from "bun:test";
import { syncIds, incomingWins, clampUpdatedAt, chunkByParams, MAX_CLOCK_SKEW_MS } from "./sync";

test("id deterministic: เครื่องสองเครื่อง bookmark บทเดียวกัน ได้ id เดียวกัน", () => {
  expect(syncIds.bookmark(42)).toBe(syncIds.bookmark(42));
  expect(syncIds.vault(7)).toBe("v7");
  expect(syncIds.progress("puzzle", "kaaba")).toBe("puzzle:kaaba");
});
test("LWW: ใหม่กว่าชนะ, เก่ากว่าแพ้, เท่ากันฝั่งเข้ามาชนะ, ไม่มีของเดิมชนะ", () => {
  expect(incomingWins({ updatedAt: 10 }, { updatedAt: 11 })).toBe(true);
  expect(incomingWins({ updatedAt: 10 }, { updatedAt: 9 })).toBe(false);
  expect(incomingWins({ updatedAt: 10 }, { updatedAt: 10 })).toBe(true);
  expect(incomingWins(null, { updatedAt: 1 })).toBe(true);
});
test("clamp: นาฬิกาเดินเร็วถูกดึงกลับ, ค่าติดลบเป็น 0", () => {
  expect(clampUpdatedAt(9_999_999_999_999, 1000)).toBe(1000 + MAX_CLOCK_SKEW_MS);
  expect(clampUpdatedAt(500, 1000)).toBe(500);
  expect(clampUpdatedAt(-5, 1000)).toBe(0);
});
test("chunk: rows×columns ไม่เกิน 100 พารามิเตอร์", () => {
  const rows = Array.from({ length: 100 }, (_, i) => i);
  for (const cols of [6, 9, 12, 13]) {
    const chunks = chunkByParams(rows, cols);
    for (const c of chunks) expect(c.length * cols).toBeLessThanOrEqual(100);
    expect(chunks.flat()).toEqual(rows);          // ไม่หาย ไม่ซ้ำ ลำดับเดิม
  }
  expect(chunkByParams([], 9)).toEqual([]);
  expect(chunkByParams([1, 2], 200)).toEqual([[1], [2]]); // คอลัมน์เยอะเกิน → อย่างน้อย 1 แถว/ก้อน
});
test("งบคำสั่ง D1: เต็ม 100 แถวของตาราง 13 คอลัมน์ ยังไม่เกิน 50 คำสั่ง/คำขอ", () => {
  // กรณีแย่สุด: 100 แถว vault (13 col) = 13 ก้อน + อีก 4 ตาราง ก้อนละ ≤ 17 → รวมยังต่ำกว่า 50 มาก
  expect(chunkByParams(Array(100).fill(0), 13).length).toBeLessThan(20);
});
