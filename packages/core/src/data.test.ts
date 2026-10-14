import { test, expect } from "bun:test";
import { normalizeArabic, arabicWords, shingles, quotedMatn } from "./arabic";
import { normalizeGrade, displayGrade, gradeTextTh } from "./grades";
import { hadithId } from "./ids";

test("normalizeArabic: ตัดสระ รวมรูปอลิฟ/ยา/ตาอ์มัรบูเฏาะฮ์", () => {
  expect(normalizeArabic("إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ")).toBe("انما الاعمال بالنيات");
  expect(normalizeArabic("عَلَى الصَّلَاةِ")).toBe("علي الصلاه");
});
test("normalizeArabic: รวม presentation forms จาก PDF", () => {
  expect(normalizeArabic("ﻷ")).toBe("لا");
});
test("normalizeArabic: ข้อความเดียวกันต่างสระ/วรรค ได้ผลเท่ากัน", () => {
  expect(normalizeArabic("قَالَ: «الدِّينُ النَّصِيحَةُ»")).toBe(normalizeArabic("قال الدين النصيحة"));
});
test("shingles + quotedMatn", () => {
  expect(shingles(arabicWords("ا ب ج د ه و ز"), 6).size).toBe(2);
  expect(quotedMatn("عن عمر قال: «إنما الأعمال بالنيات»")).toBe("إنما الأعمال بالنيات");
  expect(quotedMatn("ไม่มีเครื่องหมาย")).toBeNull();
});
test("normalizeGrade ครอบคลุมค่าที่เจอจริงใน fawazahmed0", () => {
  expect(normalizeGrade("Sahih")).toBe("sahih");
  expect(normalizeGrade("Hasan Sahih")).toBe("sahih");
  expect(normalizeGrade("Hasan")).toBe("hasan");
  expect(normalizeGrade("Da'if")).toBe("daif");
  expect(normalizeGrade("Da'if Jiddan")).toBe("daif");
  expect(normalizeGrade("Maudu'")).toBe("mawdu");
  expect(normalizeGrade("Mawdoo'")).toBe("mawdu");
  expect(normalizeGrade("Munkar")).toBe("daif");       // มุนกัร = อ่อน ไม่ใช่ปลอม
  expect(normalizeGrade("Mawdu")).toBe("mawdu");
  expect(normalizeGrade("صحيح")).toBe("sahih");
  expect(normalizeGrade("Sahih - Muttafaq 'alayh")).toBe("sahih");
});
test("displayGrade: ตรงกันหมด/ไม่ตรง/ไม่ทราบ", () => {
  expect(displayGrade(["sahih", "sahih"])).toBe("sahih");
  expect(displayGrade(["sahih", "daif"])).toBe("mixed");
  expect(displayGrade(["unknown"])).toBe("unknown");
  expect(displayGrade(["hasan", "unknown"])).toBe("hasan");
});
test("hadithId คงที่ ไม่ชนกัน รองรับเลขย่อย", () => {
  expect(hadithId("bukhari", "1")).toBe(10_000_100);
  expect(hadithId("bukhari", "402.2")).toBe(10_040_202);
  expect(hadithId("muslim", 1)).not.toBe(hadithId("bukhari", 1));
  expect(() => hadithId("nasai", "abc")).toThrow();
});

test("gradeTextTh: แปลเป็นไทยและวงเล็บของเดิมไว้", () => {
  expect(gradeTextTh("Hasan Sahih")).toBe("หะซัน เศาะฮีห์ (Hasan Sahih)");
  expect(gradeTextTh("Da'if Jiddan")).toBe("เฎาะอีฟ มาก (Da'if Jiddan)");
  expect(gradeTextTh("Sahih - Muttafaq 'alayh")).toBe("เศาะฮีห์ - มุตตะฟะกุน อะลัยฮ์ (Sahih - Muttafaq 'alayh)");
  expect(gradeTextTh("เศาะฮีห์")).toBe("เศาะฮีห์");
  expect(gradeTextTh("-")).toBe("ไม่ระบุ");
  expect(gradeTextTh("Something New")).toBe("Something New");
  expect(gradeTextTh("صحيح")).toBe("เศาะฮีห์ (Sahih)");             // ไม่มีอาหรับปนในบรรทัดไทย
  expect(gradeTextTh("حسن لغيره")).toBe("หะซัน ลิฆอยริฮี (Hasan li-ghayrihi)");
  expect(/[\u0600-\u06FF]/.test(gradeTextTh("إسناده حسن"))).toBe(false);
});
