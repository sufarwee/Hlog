import { test, expect } from "bun:test";
import { gamesByCategory, games } from "./games";

test("เฟส 1: มีเกมใน general, kids และ casual (จับผิดภาพ) — ปริศนาอักษรไขว้ยังเป็นเฟส 2", () => {
  expect(gamesByCategory(1).map((c) => c.category)).toEqual(["general", "kids", "casual"]);
  expect(games.find((g) => g.id === "crossword")!.phase).toBe(2);
});
test("หมวดเด็กทุกเกมต้องไม่บังคับให้อ่านออก", () => {
  for (const g of games.filter((g) => g.category === "kids")) expect(g.needsReading).toBe(false);
});
test("id เกมไม่ซ้ำ", () => {
  expect(new Set(games.map((g) => g.id)).size).toBe(games.length);
});
