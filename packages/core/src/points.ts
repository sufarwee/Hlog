// แต้มสะสม: กติกา + เพดานรายวัน (กันปั๊มแต้ม) — ใช้ร่วมกับ userdata.addPoints · ผู้ใช้ไม่ได้แต้มจากการ "เปิดอ่าน" (ไม่ให้ปั๊มได้)
export type PointReason = "quiz" | "practice" | "reels" | "puzzle_easy" | "puzzle_jigsaw" | "spotdiff" | "motto";
export const DAILY_CAP = 60;
/** each = แต้มต่อครั้ง · perDay = เพดานของกิจกรรมนั้นต่อวัน · unique = ได้ครั้งเดียวต่อ (กิจกรรม+เนื้อหา) ต่อวัน */
export const RULES: Record<PointReason, { th: string; each: number; perDay: number; unique: boolean; star?: number }> = {
  quiz: { th: "แบบทดสอบหะดีษ", each: 10, perDay: 30, unique: false, star: 2 },
  practice: { th: "ฝึกภาษาด้วยหะดีษ", each: 2, perDay: 10, unique: true },
  reels: { th: "จบชุด Reels รายวัน", each: 10, perDay: 10, unique: true },
  puzzle_easy: { th: "ต่อภาพ (สลับช่อง)", each: 5, perDay: 10, unique: true },
  puzzle_jigsaw: { th: "ต่อภาพ (จิ๊กซอว์)", each: 15, perDay: 30, unique: true },
  spotdiff: { th: "จับผิดภาพ", each: 10, perDay: 20, unique: true },
  motto: { th: "มอตโตประจำวัน", each: 2, perDay: 2, unique: true },
};
export interface Today { total: number; byReason: Partial<Record<PointReason, number>> }

/** แต้มที่จะได้จริง (0 ถ้าเต็มเพดานกิจกรรมหรือเพดานรายวัน) */
export function award(reason: PointReason, today: Today, stars = 0): number {
  const r = RULES[reason], want = r.each + (r.star ? r.star * Math.max(0, Math.min(3, stars)) : 0);
  const left = Math.min(r.perDay - (today.byReason[reason] ?? 0), DAILY_CAP - today.total);
  return Math.max(0, Math.min(want, left));
}

/** รางวัลตัวอย่าง (ยังไม่เปิดแลกจริง — ต้องตรวจแต้มฝั่งเซิร์ฟเวอร์ก่อน) */
export const REWARDS_DEMO = [
  { id: "ebook", th: "e-book ฟรี 1 เล่ม จากชั้นหนังสือ Hlog", cost: 300 },
  { id: "book", th: "หนังสือเล่มจริง 1 เล่ม (จัดส่งฟรีในประเทศ)", cost: 1500 },
  { id: "coupon", th: "คูปองส่วนลดร้านอาหารฮาลาลพันธมิตร", cost: 200 },
] as const;
