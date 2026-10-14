// ทำข้อความอาหรับให้เป็นมาตรฐานสำหรับ "ค้นหา/จับคู่" เท่านั้น — ห้ามใช้แสดงผล (แสดงต้นฉบับมีสระเสมอ)
const TASHKEEL = /[ؐ-ًؚ-ٰٟۖ-ۭ]/g;
const CONTROL = /[ـ​-‏؜‪-‮﻿]/g;   // ตัทวีล + เครื่องหมายทิศทาง
const PUNCT = /[^\p{L}\p{N}\s]/gu;

export function normalizeArabic(s: string): string {
  return s
    .normalize("NFKC")                      // รวม presentation forms (ﻷ → لأ) ที่เจอใน PDF
    .replace(TASHKEEL, "")
    .replace(CONTROL, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(PUNCT, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export const arabicWords = (s: string) => normalizeArabic(s).split(" ").filter(Boolean);

/** shingles ของคำติดกัน n คำ — ใช้จับคู่ตัวบทข้ามแหล่งที่สะกด/วรรคต่างกันเล็กน้อย */
export function shingles(words: readonly string[], n = 6): Set<string> {
  const out = new Set<string>();
  for (let i = 0; i + n <= words.length; i++) out.add(words.slice(i, i + n).join(" "));
  return out;
}

/** ดึงส่วนตัวบทที่อยู่ในเครื่องหมายคำพูด «…» หรือ "…" (ถ้ามี) — ตัวบทมักอยู่ในนั้น ส่วนนอกคือสายรายงาน */
export function quotedMatn(s: string): string | null {
  const m = s.match(/[«“"]([\s\S]{8,})[»”"]/);
  return m?.[1] ?? null;
}
