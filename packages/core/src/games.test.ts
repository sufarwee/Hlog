import { test, expect } from "bun:test";
import { gamesByCategory, games } from "./games";

test("เฟส 1: มีเกมใน general และ kids, ยังไม่มี casual", () => {
  const cats = gamesByCategory(1).map((c) => c.category);
  expect(cats).toEqual(["general", "kids"]);
});
test("หมวดเด็กทุกเกมต้องไม่บังคับให้อ่านออก", () => {
  for (const g of games.filter((g) => g.category === "kids")) expect(g.needsReading).toBe(false);
});
test("id เกมไม่ซ้ำ", () => {
  expect(new Set(games.map((g) => g.id)).size).toBe(games.length);
});
