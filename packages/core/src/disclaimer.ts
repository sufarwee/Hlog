// ข้อความเตือนจุดเดียวของทั้งแอป (D-017) — component/เว็บ/รูปแชร์ ต้องเรียกที่นี่ ห้าม hardcode
export type DisclaimerLevel = "none" | "soft" | "strong"; // ตรงกับ translations.disclaimer_level
export type Lang = "th" | "en";

export interface Disclaimer {
  /** แถบแดง (theme.notice) — แสดงเสมอเมื่อมีคำแปลท้องถิ่น/อังกฤษ ปิดไม่ได้ ไม่ขึ้นกับ level */
  banner: { title: string; body: string };
  /** บรรทัดย่อสำหรับการ์ด IG mode และรูปแชร์ */
  short: string;
  /** บรรทัดอำพัน (theme.warn) เพิ่มเมื่อคำแปลยังไม่ผ่านการตรวจ; null = ไม่ต้องแสดง */
  unverified: string | null;
  /** บรรทัดใต้คำอธิบายหะดีษ (ชัรห์) */
  explanation: string;
}

const T = {
  th: {
    title: "คำแปลนี้เพื่อความเข้าใจเบื้องต้นเท่านั้น",
    body: "ควรศึกษาจากภาษาอาหรับเป็นหลัก",
    short: "ศึกษาจากภาษาอาหรับเป็นหลัก",
    unverified: "คำแปลนี้ยังไม่ผ่านการตรวจโดยผู้รู้",
    explanation: "คำอธิบายตามความเข้าใจของชาวสะลัฟและปราชญ์ร่วมสมัย — ระบุแหล่งที่มาไว้ทุกรายการ",
  },
  en: {
    title: "This translation is for basic understanding only.",
    body: "Please study primarily from the Arabic text.",
    short: "Study primarily from the Arabic.",
    unverified: "This translation has not been reviewed by a scholar.",
    explanation: "Explanations follow the understanding of the Salaf and contemporary scholars, with sources cited.",
  },
} as const;

export function disclaimer(level: DisclaimerLevel, lang: Lang = "th"): Disclaimer {
  const t = T[lang];
  return {
    banner: { title: t.title, body: t.body },
    short: t.short,
    unverified: level === "none" ? null : t.unverified,
    explanation: t.explanation,
  };
}
