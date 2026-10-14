import { test, expect } from "bun:test";
import { award, DAILY_CAP, RULES } from "./points";
test("แต้มตามกติกา + ดาวของแบบทดสอบ", () => { expect(award("quiz", { total: 0, byReason: {} }, 3)).toBe(16); expect(award("practice", { total: 0, byReason: {} })).toBe(2); });
test("เพดานของกิจกรรม: ฝึกภาษาครบ 10/วันแล้วไม่ได้เพิ่ม", () => { expect(award("practice", { total: 10, byReason: { practice: 10 } })).toBe(0); expect(award("practice", { total: 9, byReason: { practice: 9 } })).toBe(1); });
test("เพดานรายวัน 60: ได้เท่าที่เหลือ ไม่เกิน", () => { expect(award("puzzle_jigsaw", { total: 55, byReason: { puzzle_jigsaw: 15 } })).toBe(5); expect(award("quiz", { total: DAILY_CAP, byReason: {} }, 3)).toBe(0); });
test("ผลรวมเพดานกิจกรรมทั้งหมดมากกว่าเพดานรายวัน (เพดานรายวันมีผลจริง)", () => { expect(Object.values(RULES).reduce((s, r) => s + r.perDay, 0)).toBeGreaterThan(DAILY_CAP); });
