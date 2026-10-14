import { test, expect } from "bun:test";
import { Database } from "bun:sqlite";
import { createUserData, type Exec } from "./userdata";
import { DEFAULT_PRAYER_SLOTS } from "./notify";

const mem = (): Exec => { const db = new Database(":memory:"); return { async all(s, p = []) { return db.query(s).all(...(p as any[])); }, async run(s, p = []) { db.query(s).run(...(p as any[])); } }; };
const make = async () => { let t = 1_000_000, u = 0; const ud = await createUserData(mem(), { now: () => (t += 10), uuid: () => `u${++u}` }); return ud; };

test("bookmark: สลับได้, ลบแล้วเป็น tombstone, เปิดใหม่ได้ id เดิม (ไม่ซ้ำ), มีโน้ต/โฟลเดอร์", async () => {
  const ud = await make();
  expect(await ud.toggleBookmark(10611400)).toBe(true); expect(await ud.isBookmarked(10611400)).toBe(true);
  expect(await ud.toggleBookmark(10611400)).toBe(false); expect(await ud.isBookmarked(10611400)).toBe(false);
  expect((await ud.listBookmarks()).length).toBe(0);
  expect(await ud.toggleBookmark(10611400)).toBe(true);
  const f = await ud.createFolder("อ่านตอนเศร้า");
  await ud.moveBookmark(10611400, f); await ud.setNote(10611400, "ชอบบทนี้");
  const [b] = await ud.listBookmarks(f); expect(b!.id).toBe("h10611400"); expect(b!.note).toBe("ชอบบทนี้");
  await ud.deleteFolder(f);
  expect((await ud.listBookmarks(null)).length).toBe(1);   // ลบโฟลเดอร์ ไม่ลบบุ๊กมาร์ก
  expect((await ud.listFolders()).length).toBe(0);
});
test("บัตรทบทวน: เพิ่ม/ซ้ำไม่เพิ่ม/ถึงกำหนด/ทบทวนแล้วเลื่อนวัน", async () => {
  const ud = await make();
  expect(await ud.addCard(1, 100)).toBe(true); expect(await ud.addCard(1, 100)).toBe(false); await ud.addCard(2, 100);
  expect((await ud.dueToday(100)).length).toBe(2);
  const n = await ud.reviewCard(1, "good", 100); expect(n!.due).toBe(101);
  expect((await ud.dueToday(100)).map((c) => c.hadithId)).toEqual([2]);
  expect((await ud.dueToday(101)).length).toBe(2);
  expect(await ud.reviewCard(999, "good", 100)).toBeNull();
  await ud.removeCard(2); expect((await ud.listCards()).length).toBe(1);
});
test("แจ้งเตือน: บันทึก 5 เวลา แก้เป็น 2 เวลา ช่องที่หายเป็น tombstone", async () => {
  const ud = await make();
  expect((await ud.saveSlots(DEFAULT_PRAYER_SLOTS)).length).toBe(5);
  const two = await ud.saveSlots([{ slotNo: 1, timeLocal: "07:00", label: "custom", enabled: true }, { slotNo: 2, timeLocal: "21:00", label: "custom", enabled: true }]);
  expect(two.length).toBe(2); expect((await ud.getSlots()).map((s) => s.timeLocal)).toEqual(["07:00", "21:00"]);
  await ud.saveSlots(DEFAULT_PRAYER_SLOTS); expect((await ud.getSlots()).length).toBe(5);
});
test("คะแนนเกม: best/stars เก็บค่าสูงสุด, plays นับ, และนับเป็น action ที่มีค่า", async () => {
  const ud = await make();
  await ud.recordResult("quiz", "easy", 70, 2); await ud.recordResult("quiz", "easy", 40, 1); await ud.recordResult("quiz", "easy", 90, 3);
  const [p] = await ud.getProgress("quiz"); expect(p).toMatchObject({ id: "quiz:easy", score: 90, best: 90, stars: 3, plays: 3 });
  await ud.recordResult("puzzle", "kaaba", 3, 3);
  expect(await ud.valuableActions()).toBe(4);
});
test("เตรียม sync: ทุกการเปลี่ยนแปลงมี dirty และ id ตรงกฎ deterministic (bookmark=h<id>)", async () => {
  const ud = await make();
  expect(await ud.dirtyCount()).toBe(0);
  await ud.toggleBookmark(5); await ud.addCard(5, 1); await ud.saveSlots(DEFAULT_PRAYER_SLOTS.slice(0, 1));
  expect(await ud.dirtyCount()).toBeGreaterThan(4);
  expect((await ud.listCards())[0]!.id).toBe("c5");
});

test("ไฮไลต์+โน้ต: เพิ่ม/ลำดับตามคำ/แก้โน้ต/ลบแล้วหาย/แยกตามภาษา/นับ dirty", async () => {
  const ud = await make();
  const a = await ud.addHighlight(7, "en", 9, 6, "the strong man", "ใจเย็นไว้");     // ส่งช่วงกลับด้านมา → เก็บเรียงแล้ว
  await ud.addHighlight(7, "en", 1, 2, "Abu Hurayrah");
  await ud.addHighlight(7, "th", 0, 0, "x");
  const en = await ud.listHighlights(7, "en");
  expect(en.map((h) => [h.from, h.to])).toEqual([[1, 2], [6, 9]]);                   // เรียงตามตำแหน่งในข้อความ
  expect(en[1]!.note).toBe("ใจเย็นไว้"); expect(en[1]!.quote).toBe("the strong man");
  expect((await ud.listHighlights(7)).length).toBe(3);
  await ud.setHighlightNote(a, "  "); expect((await ud.listHighlights(7, "en"))[1]!.note).toBeNull();
  await ud.removeHighlight(a);
  expect((await ud.listHighlights(7, "en")).length).toBe(1); expect((await ud.listAllHighlights()).length).toBe(2);
  expect(await ud.dirtyCount()).toBeGreaterThan(3);
});

test("Reels ของฉัน: เก็บสไลด์+โน้ต+ลายเส้น / แก้บางส่วนไม่ทับส่วนอื่น / ลบแล้วเก็บใหม่ได้ / จำกัดขนาดลายเส้น", async () => {
  const ud = await make();
  const id = await ud.saveReel(7, 2, "en", "rather, the strong man is the one", { note: "จำง่าย" });
  expect(id).toBe("r7:2");
  await ud.saveReel(7, 2, "en", "rather, the strong man is the one", { drawing: '[{"c":"#fff","w":3,"p":[[0.1,0.2],[0.3,0.4]]}]' });
  const r = (await ud.getReel(7, 2))!; expect(r.note).toBe("จำง่าย"); expect(r.drawing).toContain("0.1");
  await ud.saveReel(7, 2, "en", "x", { note: "  " });                       // โน้ตว่าง = ลบโน้ต แต่ยังเก็บลายเส้น
  expect((await ud.getReel(7, 2))!.note).toBeNull(); expect((await ud.getReel(7, 2))!.drawing).not.toBeNull();
  await ud.saveReel(7, 3, "en", "y", { drawing: "z".repeat(300_000) });      // ใหญ่เกิน → ไม่เก็บลายเส้น
  expect((await ud.getReel(7, 3))!.drawing).toBeNull();
  expect((await ud.listReels()).length).toBe(2);
  await ud.removeReel(7, 2); expect(await ud.getReel(7, 2)).toBeNull(); expect((await ud.listReels()).length).toBe(1);
  await ud.saveReel(7, 2, "en", "again"); expect((await ud.getReel(7, 2))!.text).toBe("again");
});

test("แต้ม: ได้ตามกติกา / ทำซ้ำวันเดียวกันไม่ได้เพิ่ม / เพดานกิจกรรมและรายวัน / แบบทดสอบทำซ้ำได้ / วันใหม่รีเซ็ต", async () => {
  const ud = await make();
  expect(await ud.addPoints("puzzle_jigsaw", "mali", 100)).toBe(15);
  expect(await ud.addPoints("puzzle_jigsaw", "mali", 100)).toBe(0);                 // ภาพเดิม วันเดิม
  expect(await ud.addPoints("puzzle_jigsaw", "taj", 100)).toBe(15);
  expect(await ud.addPoints("puzzle_jigsaw", "kaaba", 100)).toBe(0);                // เต็มเพดานกิจกรรม 30/วัน
  expect(await ud.addPoints("quiz", "easy", 100, 3)).toBe(16);
  expect(await ud.addPoints("quiz", "easy", 100, 3)).toBe(14);                      // ชนเพดานรายวัน 60: 30+16 → เหลือ 14
  expect(await ud.addPoints("spotdiff", "x", 100)).toBe(0);                         // เต็ม 60 แล้ว
  expect((await ud.todayPoints(100)).total).toBe(60);
  expect(await ud.addPoints("spotdiff", "x", 101)).toBe(10);                        // วันใหม่
  expect(await ud.pointsTotal()).toBe(70);
});
