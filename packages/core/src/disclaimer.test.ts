import { test, expect } from "bun:test";
import { disclaimer } from "./disclaimer";

test("แถบหลักมีเสมอ แม้ Verified (level none)", () => {
  const d = disclaimer("none");
  expect(d.banner.body).toContain("ภาษาอาหรับเป็นหลัก");
  expect(d.unverified).toBeNull();
});
test("soft/strong เพิ่มบรรทัดยังไม่ตรวจ", () => {
  expect(disclaimer("soft").unverified).not.toBeNull();
  expect(disclaimer("strong", "en").unverified).toContain("not been reviewed");
});
test("ทุกภาษา/ระดับ ต้องพูดถึงภาษาอาหรับ", () => {
  for (const l of ["none", "soft", "strong"] as const)
    for (const lang of ["th", "en"] as const) {
      const d = disclaimer(l, lang);
      expect(/อาหรับ|Arabic/.test(d.banner.body + d.short)).toBe(true);
    }
});
