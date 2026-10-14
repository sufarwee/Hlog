// เสียงอ่านของเครื่อง (expo-speech): ฟรี ไม่มีโควตา ใช้ได้ออฟไลน์ถ้าเครื่องมีเสียงภาษานั้น
import * as Speech from "expo-speech";

const TAG: Record<string, string> = { en: "en-US", ar: "ar-SA", th: "th-TH", vi: "vi-VN", zh: "zh-CN", ja: "ja-JP", km: "km-KH", my: "my-MM", ms: "ms-MY", id: "id-ID", lo: "lo-LA" };
let voices: string[] | null = null;

/** เครื่องมีเสียงอ่านภาษานี้ไหม (iOS/Android บางเครื่องไม่มีเสียงเขมร พม่า ลาว ฯลฯ) */
export async function hasVoice(lang: string): Promise<boolean> {
  try {
    if (!voices) voices = (await Speech.getAvailableVoicesAsync()).map((v) => v.language.toLowerCase().replace("_", "-"));
    const base = (TAG[lang] ?? lang).toLowerCase().slice(0, 2);
    return voices.some((l) => l.startsWith(base));
  } catch { return true; }   // ตรวจไม่ได้ = ลองอ่านเลย
}

export type SpeakResult = "ok" | "no-voice";
export async function speak(text: string, lang: string, onDone?: () => void, rate?: number): Promise<SpeakResult> {
  Speech.stop();
  if (!(await hasVoice(lang))) return "no-voice";
  Speech.speak(text, { language: TAG[lang] ?? lang, rate: rate ?? (lang === "ar" ? 0.8 : 0.92), onDone, onStopped: onDone, onError: onDone });
  return "ok";
}
export const stopSpeaking = () => Speech.stop();

export const noVoiceMessage = (langName: string) => `เครื่องนี้ยังไม่มีเสียงอ่านภาษา${langName} — เพิ่มได้ที่ ตั้งค่า → การช่วยการเข้าถึง → เนื้อหาที่พูดได้ (iPhone) หรือ ตั้งค่า → ระบบ → ภาษา → แปลงข้อความเป็นเสียง (Android)`;
