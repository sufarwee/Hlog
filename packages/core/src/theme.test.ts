import { test, expect } from "bun:test";
import { themeList, readerThemeList, contrast } from "./theme";

for (const t of [...themeList, ...readerThemeList]) {
  test(`${t.id}: อ่านออก (WCAG AA)`, () => {
    expect(contrast(t.text, t.bg)).toBeGreaterThanOrEqual(7);          // เนื้อหาหลัก AAA
    expect(contrast(t.text, t.surface)).toBeGreaterThanOrEqual(7);
    expect(contrast(t.textMuted, t.bg)).toBeGreaterThanOrEqual(4.5);   // ข้อความรอง AA
    expect(contrast(t.textMuted, t.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.onAccent, t.accent)).toBeGreaterThanOrEqual(4.5); // ตัวอักษรบนปุ่ม
    expect(contrast(t.accent, t.bg)).toBeGreaterThanOrEqual(3);        // accent เป็น UI/ไอคอน
    expect(contrast(t.ok, t.bg)).toBeGreaterThanOrEqual(3);
    expect(contrast(t.warn, t.bg)).toBeGreaterThanOrEqual(4.5);        // warn มีตัวอักษร (disclaimer)
  });
  test(`${t.id}: แถบเตือนสีแดงเด่นและอ่านออก`, () => {
    expect(contrast(t.onNotice, t.notice)).toBeGreaterThanOrEqual(7);  // ข้อความเตือนสำคัญ → AAA
    expect(contrast(t.notice, t.bg)).toBeGreaterThanOrEqual(3);        // แถบต้องแยกจากพื้นหลังชัด
    expect(contrast(t.notice, t.surface)).toBeGreaterThanOrEqual(3);   // และแยกจากการ์ด
  });
}
