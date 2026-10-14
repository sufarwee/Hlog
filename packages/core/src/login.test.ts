import { test, expect } from "bun:test";
import { loginOrder, loginFlow } from "./login";

const on = { line: true, google: true, apple: true, microsoft: true };

test("ไทย: LINE มาก่อน", () => {
  expect(loginOrder({ platform: "android", country: "TH", enabled: on })[0]).toBe("line");
});
test("iOS นอก LINE-country: Apple มาก่อน", () => {
  expect(loginOrder({ platform: "ios", country: "VN", enabled: on })[0]).toBe("apple");
});
test("Android: Google มาก่อน และไม่มี Apple", () => {
  const o = loginOrder({ platform: "android", country: "VN", enabled: on });
  expect(o[0]).toBe("google");
  expect(o).not.toContain("apple");
});
test("ใช้ครั้งก่อนต้องขึ้นก่อนเสมอ", () => {
  expect(loginOrder({ platform: "ios", country: "TH", lastUsed: "microsoft", enabled: on })[0]).toBe("microsoft");
});
test("แสดงเฉพาะ provider ที่เปิด และไม่ซ้ำ", () => {
  const o = loginOrder({ platform: "ios", country: "TH", lastUsed: "line", enabled: { line: true, google: true } });
  expect(o).toEqual(["line", "google"]);
});
test("ไม่มี provider เปิดเลย → ว่าง (แอปต้องใช้ได้แบบ guest)", () => {
  expect(loginOrder({ platform: "web", enabled: {} })).toEqual([]);
});
test("flow เร็ว: iOS Apple/Google = sheet เดียว, LINE = สลับแอป", () => {
  expect(loginFlow("apple", "ios")).toBe("native-sheet");
  expect(loginFlow("google", "android")).toBe("native-sheet");
  expect(loginFlow("line", "android")).toBe("app-switch");
  expect(loginFlow("microsoft", "ios")).toBe("browser");
});
