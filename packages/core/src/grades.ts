// แปลงสตริงเกรดจากต้นทาง → หมวดมาตรฐาน · เก็บสตริงเดิมไว้เสมอ (hadith_grades.grade) — การแปลงนี้ใช้กรอง/แสดงสีเท่านั้น
// ⚠ การจัด "Hasan Sahih" (ศัพท์ของอัต-ติรมิซีย์) เป็น sahih เป็นการตัดสินใจเพื่อจัดกลุ่ม — เจ้าของตรวจได้ใน DECISIONS (D-021)
export type GradeNorm = "sahih" | "hasan" | "daif" | "mawdu" | "unknown";

export function normalizeGrade(raw: string): GradeNorm {
  const s = raw.toLowerCase();
  if (/maw?d[uo]o?['‘’]?|maud[uo]o?['‘’]?|fabricat|موضوع|ba?til|باطل/.test(s)) return "mawdu";
  // มุนกัร/ชาซ = หะดีษอ่อนประเภทหนึ่ง (ไม่ใช่ปลอม)
  if (/da'?if|da‘if|daeef|weak|ضعيف|shadh|شاذ|munkar|منكر/.test(s)) return "daif";
  if (/sahih|صحيح/.test(s)) return "sahih";
  if (/hasan|حسن/.test(s)) return "hasan";
  return "unknown";
}

/** เกรดที่แสดงเดี่ยวๆ: ทุกผู้ตรวจตรงกัน → ค่านั้น · ไม่ตรงกัน → "mixed" (UI ให้เปิดดูรายคน) · ยังไม่ต้องเลือกผู้ตรวจหลัก (Q7) */
export function displayGrade(norms: readonly GradeNorm[]): GradeNorm | "mixed" {
  const known = norms.filter((g) => g !== "unknown");
  if (known.length === 0) return "unknown";
  return known.every((g) => g === known[0]) ? known[0]! : "mixed";
}

/** แปลคำเกรดเป็นไทยทีละคำ แล้ววงเล็บของเดิมไว้เสมอเพื่อความโปร่งใส: "Hasan Sahih" → "หะซัน เศาะฮีห์ (Hasan Sahih)"
 *  ⚠ เป็นการทับศัพท์ ไม่ใช่การตัดสินเกรดใหม่ — คำที่ไม่รู้จักคงไว้ตามต้นฉบับ */
const TH_WORDS: Array<[RegExp, string]> = [
  [/muttafaq\s*['‘’]?\s*alayh/gi, "มุตตะฟะกุน อะลัยฮ์"], [/li\s*ghairihi|lighairihi/gi, "ลิฆอยริฮี"],
  [/sahih/gi, "เศาะฮีห์"], [/hasan/gi, "หะซัน"], [/da['‘’]?if|daeef/gi, "เฎาะอีฟ"], [/jiddan/gi, "มาก"],
  [/maw?d[uo]o?['‘’]?|maud[uo]o?['‘’]?/gi, "เมาฎูอ์"], [/munkar/gi, "มุงกัร"], [/shadh/gi, "ชาซ"],
  [/mauquf|mawquf/gi, "เมากูฟ"], [/maqtu['‘’]?/gi, "มักฏูอ์"], [/mursal/gi, "มุรสัล"],
  [/isn?aa?d/gi, "สายรายงาน"], [/malool|ma['‘’]?lul/gi, "มีข้อบกพร่องแอบแฝง"], [/\band\b/gi, "และ"],
];
export function gradeTextTh(raw: string): string {
  const t = raw.trim(); if (!t || t === "-") return "ไม่ระบุ";
  if (/[\u0E00-\u0E7F]/.test(t)) return t;                    // เป็นไทยอยู่แล้ว (เช่น จาก HadeethEnc)
  // อาหรับ (เช่น HadeethEnc "صحيح"): ไม่วางอาหรับปนในบรรทัดไทย (ทิศทางตัวอักษรตีกัน) → แปลเป็นไทย + อังกฤษ
  if (/[\u0600-\u06FF]/.test(t)) {
    const AR: Array<[RegExp, string, string]> = [[/صحيح/g, "เศาะฮีห์", "Sahih"], [/حسن/g, "หะซัน", "Hasan"], [/ضعيف/g, "เฎาะอีฟ", "Da'if"],
      [/موضوع/g, "เมาฎูอ์", "Mawdu'"], [/لغيره/g, "ลิฆอยริฮี", "li-ghayrihi"], [/إسناده|اسناده/g, "สายรายงาน", "its chain"], [/جدا/g, "มาก", "jiddan"]];
    const th: string[] = [], en: string[] = [];
    for (const [re, a, b] of AR) if (re.test(t)) { th.push(a); en.push(b); }
    return th.length ? `${th.join(" ")} (${en.join(" ")})` : "ดูต้นฉบับอาหรับ";
  }
  let out = t; for (const [re, th] of TH_WORDS) out = out.replace(re, th);
  return out === t ? t : `${out} (${t})`;
}

/** ลำดับแสดงเกรดเมื่อผู้รู้เห็นต่าง: เศาะฮีห์/หะซัน ขึ้นก่อน → อื่นๆ → เฎาะอีฟ → เมาฎูอ์ (เจ้าของสั่ง 2026-10-15) · ในเกรดเดียวกัน ผู้รวบรวมคัมภีร์ก่อน */
const RANK: Record<string, number> = { sahih: 0, hasan: 1, unknown: 2, mixed: 2, daif: 3, mawdu: 4 };
export function sortGrades<T extends { graderId: string; gradeNorm: string }>(grades: readonly T[]): T[] {
  return [...grades].sort((a, b) =>
    (RANK[a.gradeNorm] ?? 2) - (RANK[b.gradeNorm] ?? 2) ||
    Number(b.graderId === "compilation") - Number(a.graderId === "compilation") ||
    a.graderId.localeCompare(b.graderId));
}
