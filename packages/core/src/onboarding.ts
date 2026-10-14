// Onboarding ครั้งแรก (D-019): หน้า login (ข้ามได้) → หน้าตั้งค่าเริ่มต้นหน้าเดียว (ข้ามได้) → เข้าแอป
import type { ThemeId } from "./theme";

export type OnboardingStep = "login" | "setup" | "done";
export type OnboardingEvent = "login_success" | "skip_login" | "setup_done" | "skip_setup";

export interface OnboardingState {
  step: OnboardingStep;
  loginSkippedAt: number | null;   // epoch ms — ไว้คุมการถามซ้ำ
}
export const initialOnboarding: OnboardingState = { step: "login", loginSkippedAt: null };

export function onboardingNext(s: OnboardingState, e: OnboardingEvent, now = Date.now()): OnboardingState {
  switch (s.step) {
    case "login":
      if (e === "login_success") return { step: "setup", loginSkippedAt: null };
      if (e === "skip_login") return { step: "setup", loginSkippedAt: now };
      return s;
    case "setup":
      if (e === "setup_done" || e === "skip_setup") return { ...s, step: "done" };
      return s;
    default:
      return s;
  }
}

/** ค่าเริ่มต้นของหน้าตั้งค่า — ถ้าผู้ใช้กดข้าม ใช้ค่านี้ทั้งหมด (ไม่ต้องถามอะไรอีก) */
export interface SetupChoices {
  localLang: "th" | "lo" | "vi" | "my" | "km" | "zh" | "ja" | "ms" | "id" | "en";
  openMode: "random" | "mood";
  theme: ThemeId | "system";
}
const LANG_BY_REGION: Record<string, SetupChoices["localLang"]> = {
  TH: "th", LA: "lo", VN: "vi", MM: "my", KH: "km", CN: "zh", TW: "zh", JP: "ja", MY: "ms", ID: "id",
};
export function defaultSetup(region?: string): SetupChoices {
  return { localLang: LANG_BY_REGION[region?.toUpperCase() ?? ""] ?? "en", openMode: "random", theme: "system" };
}

/** ถามให้ login อีกครั้งหลังข้าม? เบา ไม่รบกวน: หลังทำ action มีค่าครบ 3 ครั้ง และไม่ถามซ้ำภายใน 14 วัน */
export const LOGIN_REPROMPT_DAYS = 14;
export const LOGIN_REPROMPT_AFTER_ACTIONS = 3;
export function shouldPromptLogin(o: {
  loggedIn: boolean; valuableActions: number; lastDismissedAt: number | null; now?: number;
}): boolean {
  if (o.loggedIn) return false;
  if (o.valuableActions < LOGIN_REPROMPT_AFTER_ACTIONS) return false;
  const now = o.now ?? Date.now();
  if (o.lastDismissedAt && now - o.lastDismissedAt < LOGIN_REPROMPT_DAYS * 86_400_000) return false;
  return true;
}
