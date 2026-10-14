import { test, expect } from "bun:test";
import { newCard, review, dueCards, epochDay } from "./srs";
import { shuffleTiles, isSolved, swapTiles, minSwaps, stars, correctCount } from "./puzzle";
import { prayerTimesLocal, slotsFromPrayerTimes, dayPart, notifyCopy, normalizeSlots, DEFAULT_PRAYER_SLOTS, parseTime } from "./notify";

const seeded = (seed: number) => () => (seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32;

test("SRS: ตอบง่ายต่อเนื่อง ช่วงห่างเพิ่มขึ้น · ตอบยากกลับมาพรุ่งนี้และ ease ลด (ไม่ต่ำกว่า 1.3)", () => {
  let c = newCard(100);
  const steps: number[] = [];
  for (let i = 0; i < 5; i++) { c = review(c, "good", c.due); steps.push(c.interval); }
  expect(steps[0]).toBe(1); expect(steps[1]).toBe(3);
  for (let i = 1; i < steps.length; i++) expect(steps[i]!).toBeGreaterThan(steps[i - 1]!);
  const h = review(c, "hard", c.due);
  expect(h.interval).toBe(1); expect(h.reps).toBe(0); expect(h.ease).toBeLessThan(c.ease);
  let low = newCard(0); for (let i = 0; i < 20; i++) low = review(low, "hard", i);
  expect(low.ease).toBeGreaterThanOrEqual(1.3);
});
test("SRS: easy ได้ช่วงห่างมากกว่า good · due = วันนี้ + interval", () => {
  const a = review(newCard(10), "good", 10), b = review(newCard(10), "easy", 10);
  expect(b.interval).toBeGreaterThan(a.interval); expect(a.due).toBe(10 + a.interval);
});
test("dueCards: เฉพาะที่ถึงกำหนด เรียงค้างนานสุดก่อน จำกัดจำนวน", () => {
  const cards = [{ id: "a", due: 5 }, { id: "b", due: 1 }, { id: "c", due: 9 }, { id: "d", due: 3 }];
  expect(dueCards(cards, 5).map((c) => c.id)).toEqual(["b", "d", "a"]);
  expect(dueCards(cards, 5, 2).map((c) => c.id)).toEqual(["b", "d"]);
  expect(epochDay(new Date("2026-10-14T12:00:00Z"))).toBe(20740);
});
test("puzzle: shuffle ไม่ใช่ identity, ช่องที่ถูกอยู่ ≤ ⌊cells/3⌋, เป็น permutation, ทุกขนาด", () => {
  for (const g of [2, 3, 4, 5]) for (let s = 1; s <= 50; s++) {
    const a = shuffleTiles(g, seeded(s));
    expect([...a].sort((x, y) => x - y)).toEqual(Array.from({ length: g * g }, (_, i) => i));
    expect(isSolved(a)).toBe(false);
    expect(correctCount(a)).toBeLessThanOrEqual(Math.floor((g * g) / 3));
  }
});
test("puzzle: สลับแล้วแก้ได้ครบด้วย minSwaps ครั้ง และได้ 3 ดาว", () => {
  let st = shuffleTiles(3, seeded(7)); const st0 = [...st]; let moves = 0;
  for (let i = 0; i < st.length; i++) while (st[i] !== i) { st = swapTiles(st, i, st[i]!); moves++; }
  expect(isSolved(st)).toBe(true); expect(moves).toBe(minSwaps(st0)); expect(stars(moves, st0)).toBe(3);
  expect(stars(minSwaps(st0) * 4 + 10, st0)).toBe(1);
});
test("เวลาละหมาด: กรุงเทพฯ ตุลาคม ซุบฮิ 04:xx-05:xx, มัฆริบ 17:xx-18:xx (ตามเขตเวลาไทย ไม่ใช่เครื่อง)", () => {
  const t = prayerTimesLocal(13.7563, 100.5018, new Date("2026-10-14T05:00:00Z"), "Asia/Bangkok", "TH");
  expect(+t.fajr.slice(0, 2)).toBeGreaterThanOrEqual(4); expect(+t.fajr.slice(0, 2)).toBeLessThanOrEqual(5);
  expect(+t.maghrib.slice(0, 2)).toBeGreaterThanOrEqual(17); expect(+t.maghrib.slice(0, 2)).toBeLessThanOrEqual(18);
  expect(+t.dhuhr.slice(0, 2)).toBe(12);
  const order = [t.fajr, t.dhuhr, t.asr, t.maghrib, t.isha]; expect([...order].sort()).toEqual(order);
});
test("เวลาละหมาด: โตเกียวใช้เขตเวลาญี่ปุ่น (คนละเวลากับกรุงเทพฯ)", () => {
  const bkk = prayerTimesLocal(13.75, 100.5, new Date("2026-10-14T05:00:00Z"), "Asia/Bangkok");
  const tyo = prayerTimesLocal(35.68, 139.69, new Date("2026-10-14T05:00:00Z"), "Asia/Tokyo");
  expect(tyo.fajr).not.toBe(bkk.fajr); expect(+tyo.fajr.slice(0, 2)).toBeLessThanOrEqual(5);
});
test("slotsFromPrayerTimes: เลื่อน +10 นาที ข้ามเที่ยงคืนได้ และเลข 1-5", () => {
  const s = slotsFromPrayerTimes({ fajr: "05:00", dhuhr: "12:00", asr: "15:00", maghrib: "18:00", isha: "23:55" });
  expect(s.map((x) => x.timeLocal)).toEqual(["05:10", "12:10", "15:10", "18:10", "00:05"]);
  expect(s.map((x) => x.slotNo)).toEqual([1, 2, 3, 4, 5]);
});
test("dayPart + notifyCopy: ครบทุกช่วง ไม่มีอาหรับ/อีโมจิ และวนข้อความตามวัน", () => {
  expect([dayPart("06:00"), dayPart("12:30"), dayPart("15:30"), dayPart("18:30"), dayPart("22:00"), dayPart("02:00")]).toEqual(["morning", "noon", "afternoon", "evening", "night", "night"]);
  for (const lang of ["th", "en"] as const) for (const t of ["06:00", "12:00", "15:00", "18:00", "22:00"]) for (let d = 0; d < 3; d++) {
    const c = notifyCopy(t, lang, d);
    expect(/[؀-ۿ]|\p{Extended_Pictographic}/u.test(c.title + c.body)).toBe(false);
    expect(c.title.length).toBeGreaterThan(2);
  }
  expect(notifyCopy("06:00", "th", 0).title).not.toBe(notifyCopy("06:00", "th", 1).title);
});
test("normalizeSlots: ตัดเวลาผิด/ซ้ำ จำกัด 5 ช่อง เรียงเวลา เลขช่องใหม่", () => {
  const raw = [...DEFAULT_PRAYER_SLOTS, { slotNo: 9, timeLocal: "25:00", label: "custom" as const, enabled: true }, { slotNo: 8, timeLocal: "06:00", label: "custom" as const, enabled: true }, { slotNo: 7, timeLocal: "07:00", label: "custom" as const, enabled: true }];
  const n = normalizeSlots(raw);
  expect(n.length).toBe(5); expect(n.map((s) => s.slotNo)).toEqual([1, 2, 3, 4, 5]);
  expect(n.map((s) => s.timeLocal)).toEqual([...n.map((s) => s.timeLocal)].sort()); expect(new Set(n.map((s) => s.timeLocal)).size).toBe(5);
  expect(parseTime("24:00")).toBeNull();
});
