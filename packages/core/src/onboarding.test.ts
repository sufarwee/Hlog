import { test, expect } from "bun:test";
import { initialOnboarding as init, onboardingNext as next, defaultSetup, shouldPromptLogin } from "./onboarding";

test("เริ่มที่หน้า login", () => expect(init.step).toBe("login"));
test("login สำเร็จ → setup", () => expect(next(init, "login_success").step).toBe("setup"));
test("ข้าม login → setup และจำเวลาที่ข้าม", () => {
  const s = next(init, "skip_login", 1000);
  expect(s).toEqual({ step: "setup", loginSkippedAt: 1000 });
});
test("ข้าม setup → done", () => expect(next(next(init, "skip_login"), "skip_setup").step).toBe("done"));
test("event ผิดขั้นไม่ทำให้ state เปลี่ยน", () => {
  expect(next(init, "setup_done")).toBe(init);
  const done = next(next(init, "login_success"), "setup_done");
  expect(next(done, "skip_login")).toBe(done);
});
test("ค่าเริ่มต้นตามประเทศ", () => {
  expect(defaultSetup("th").localLang).toBe("th");
  expect(defaultSetup("JP").localLang).toBe("ja");
  expect(defaultSetup("FR").localLang).toBe("en");
  expect(defaultSetup().theme).toBe("system");
});
test("ถามให้ login: ต้องครบ 3 action, ไม่ถามถ้า login แล้ว, เว้น 14 วัน", () => {
  const day = 86_400_000, now = 100 * day;
  expect(shouldPromptLogin({ loggedIn: false, valuableActions: 2, lastDismissedAt: null, now })).toBe(false);
  expect(shouldPromptLogin({ loggedIn: false, valuableActions: 3, lastDismissedAt: null, now })).toBe(true);
  expect(shouldPromptLogin({ loggedIn: true, valuableActions: 9, lastDismissedAt: null, now })).toBe(false);
  expect(shouldPromptLogin({ loggedIn: false, valuableActions: 9, lastDismissedAt: now - 13 * day, now })).toBe(false);
  expect(shouldPromptLogin({ loggedIn: false, valuableActions: 9, lastDismissedAt: now - 15 * day, now })).toBe(true);
});
