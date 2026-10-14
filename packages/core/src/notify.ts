// แจ้งเตือน 1-5 ครั้ง/วัน + แนะนำตามเวลาละหมาด — docs/design/notifications.md (คำนวณในเครื่อง ไม่ใช้ server)
import { Coordinates, CalculationMethod, PrayerTimes } from "adhan";

export type SlotLabel = "fajr" | "dhuhr" | "asr" | "maghrib" | "isha" | "custom";
export type DayPart = "morning" | "noon" | "afternoon" | "evening" | "night";
export interface Slot { slotNo: number; timeLocal: string; label: SlotLabel; enabled: boolean }

export const MAX_SLOTS = 5;
export const DEFAULT_PRAYER_SLOTS: Slot[] = ([["fajr", "06:00"], ["dhuhr", "12:30"], ["asr", "15:30"], ["maghrib", "18:30"], ["isha", "20:30"]] as const)
  .map(([label, timeLocal], i) => ({ slotNo: i + 1, timeLocal, label, enabled: true }));

const pad = (n: number) => String(n).padStart(2, "0");
export const parseTime = (t: string) => { const m = t.match(/^([01]\d|2[0-3]):([0-5]\d)$/); return m ? { h: +m[1]!, m: +m[2]! } : null; };

/** วิธีคำนวณตามประเทศ (เฟส 1: ค่าเริ่มต้นต่อภูมิภาค; ผู้ใช้เลือกเองได้เฟส 2) */
function methodFor(country?: string) {
  const c = (country ?? "").toUpperCase();
  if (["MY", "SG", "BN", "ID", "TH"].includes(c)) return CalculationMethod.Singapore();   // เอเชียตะวันออกเฉียงใต้ (ใกล้เคียง JAKIM/MUIS)
  if (c === "JP" || c === "CN" || c === "VN" || c === "KH" || c === "LA" || c === "MM") return CalculationMethod.MuslimWorldLeague();
  return CalculationMethod.MuslimWorldLeague();
}

/** เวลาละหมาด 5 เวลาเป็น "HH:mm" ตามเขตเวลา tz (IANA) ของผู้ใช้ — ไม่ใช้ timezone ของเครื่อง dev */
export function prayerTimesLocal(lat: number, lng: number, date: Date, tz: string, country?: string) {
  const t = new PrayerTimes(new Coordinates(lat, lng), date, methodFor(country));
  const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: false });
  const f = (d: Date) => fmt.format(d).replace(/^24:/, "00:");
  return { fajr: f(t.fajr), dhuhr: f(t.dhuhr), asr: f(t.asr), maghrib: f(t.maghrib), isha: f(t.isha) };
}

/** เติม 5 ช่องตามเวลาละหมาด + เลื่อนไปหลังละหมาด offsetMin นาที (ค่าเริ่มต้น 10) */
export function slotsFromPrayerTimes(times: Record<Exclude<SlotLabel, "custom">, string>, offsetMin = 10): Slot[] {
  return (["fajr", "dhuhr", "asr", "maghrib", "isha"] as const).map((label, i) => {
    const p = parseTime(times[label])!; const total = (p.h * 60 + p.m + offsetMin) % 1440;
    return { slotNo: i + 1, timeLocal: `${pad(Math.floor(total / 60))}:${pad(total % 60)}`, label, enabled: true };
  });
}

/** ช่วงของวันจากเวลา (ใช้เลือกข้อความแจ้งเตือน) */
export function dayPart(timeLocal: string): DayPart {
  const p = parseTime(timeLocal); const h = p ? p.h : 12;
  return h < 5 ? "night" : h < 11 ? "morning" : h < 14 ? "noon" : h < 17 ? "afternoon" : h < 20 ? "evening" : "night";
}

const COPY: Record<"th" | "en", Record<DayPart, Array<{ title: string; body: string }>>> = {
  th: {
    morning: [{ title: "เริ่มวันใหม่", body: "หะดีษสั้นๆ 2 บทสำหรับเช้านี้" }, { title: "อรุณสวัสดิ์", body: "ใช้เวลา 1 นาที อ่านข้อคิดก่อนเริ่มวัน" }],
    noon: [{ title: "พักสักครู่", body: "วันนี้เป็นอย่างไรบ้าง? มีข้อคิดสั้นๆ รออยู่" }, { title: "พักสายตา 1 นาที", body: "มาอ่านหะดีษสั้นๆ กัน" }],
    afternoon: [{ title: "ช่วงบ่าย", body: "ใจเหลือพลังเท่าไหร่? มีข้อคิดรออยู่" }, { title: "พักหายใจ", body: "หะดีษสั้นๆ ช่วยเติมกำลังใจ" }],
    evening: [{ title: "ช่วงเย็น", body: "วางความเหนื่อยของวันนี้ แล้วมาอ่านกัน" }, { title: "ใกล้จบวันแล้ว", body: "มีข้อคิด 2 บทให้ทบทวนวันนี้" }],
    night: [{ title: "ก่อนนอน", body: "ใจสงบดีไหม? อ่านหะดีษสั้นๆ ก่อนพัก" }, { title: "คืนนี้", body: "ข้อคิดเบาๆ ก่อนหลับตา" }],
  },
  en: {
    morning: [{ title: "Good morning", body: "Two short hadith for this morning" }],
    noon: [{ title: "Take a pause", body: "How is your day? A short reflection is waiting" }],
    afternoon: [{ title: "Afternoon", body: "How is your energy? A short reflection is waiting" }],
    evening: [{ title: "Evening", body: "Set today's tiredness down and read a little" }],
    night: [{ title: "Before bed", body: "A gentle reflection before you rest" }],
  },
};
/** ข้อความแจ้งเตือน (วนตามวัน ไม่ซ้ำทุกวัน) — ห้ามมีอาหรับ/อีโมจิในข้อความ (D-026) */
export function notifyCopy(timeLocal: string, lang: "th" | "en" = "th", dayIndex = 0) {
  const list = COPY[lang][dayPart(timeLocal)]; return list[Math.abs(dayIndex) % list.length]!;
}

/** ตรวจ/จัดช่องก่อนบันทึก: ≤5 ช่อง เวลาถูกรูปแบบ ไม่ซ้ำเวลา เรียงตามเวลา แล้วเลขช่อง 1..n ใหม่ */
export function normalizeSlots(input: readonly Slot[]): Slot[] {
  const seen = new Set<string>(), out: Slot[] = [];
  for (const s of [...input].sort((a, b) => a.timeLocal.localeCompare(b.timeLocal))) {
    if (!parseTime(s.timeLocal) || seen.has(s.timeLocal) || out.length >= MAX_SLOTS) continue;
    seen.add(s.timeLocal); out.push({ ...s, slotNo: out.length + 1 });
  }
  return out;
}
