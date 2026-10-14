// แชร์หะดีษ: ข้อความ (แผ่นแชร์ของระบบ) หรือการ์ดภาพ — ทั้งสองแบบต้องมี เลข/เกรด/ที่มา และแถบเตือน "ควรศึกษาจากภาษาอาหรับเป็นหลัก" เสมอ (D-017)
import { Share } from "react-native";
import * as Sharing from "expo-sharing";
import { captureRef } from "react-native-view-shot";
import { disclaimer, type HadithView } from "@hlog/core";

export const LANG_NAME: Record<string, string> = { th: "ไทย", vi: "เวียดนาม", zh: "จีน", ja: "ญี่ปุ่น", km: "เขมร", my: "พม่า", ms: "มาเลย์", id: "อินโดนีเซีย", en: "อังกฤษ" };
const GRADE_TH: Record<string, string> = { sahih: "เศาะฮีห์", hasan: "หะซัน", daif: "เฎาะอีฟ", mawdu: "เมาฎูอ์", mixed: "ผู้รู้ให้เกรดต่างกัน", unknown: "ไม่ระบุเกรด" };

export const refLine = (h: HadithView) => `${h.collectionName.th}${h.hadithNo ? ` · หะดีษที่ ${h.hadithNo}` : ""} · ${GRADE_TH[h.grade ?? "unknown"] ?? ""}`;
export const noticeText = (h: HadithView) => disclaimer(h.local?.disclaimerLevel ?? "soft", "th").banner.body;
/** คำแปลที่ใช้ในการแชร์: ภาษาของผู้ใช้ก่อน ไม่มีใช้อังกฤษ */
export function shareTranslation(h: HadithView): { lang: string; text: string; source: string } | null {
  if (h.local) return { lang: h.local.lang, text: h.local.text, source: h.sources.local?.name ?? h.local.sourceName };
  if (h.en) return { lang: "en", text: h.en.text, source: h.sources.en?.name ?? "" };
  return null;
}

export function buildShareText(h: HadithView): string {
  const t = shareTranslation(h);
  return [
    h.matnAr ?? h.textAr, "",
    t ? `${t.text}\n(คำแปลภาษา${LANG_NAME[t.lang] ?? t.lang})` : null, "",
    refLine(h), t ? `ที่มาคำแปล: ${t.source}` : null, `ตัวบท/เลข/เกรด: ${h.sources.ar.name}`,
    t ? `หมายเหตุ: ${noticeText(h)}` : null, "— Hlog",
  ].filter((x) => x !== null).join("\n");
}
export const shareAsText = (h: HadithView) => Share.share({ message: buildShareText(h) });

/** จับภาพการ์ดที่วาดไว้นอกจอ แล้วเปิดแผ่นแชร์ของระบบ (ไม่รองรับบนเว็บพรีวิว) */
export async function shareAsImage(cardRef: unknown): Promise<boolean> {
  if (!(await Sharing.isAvailableAsync())) return false;
  const uri = await captureRef(cardRef as never, { format: "png", quality: 1, result: "tmpfile" });
  await Sharing.shareAsync(uri, { mimeType: "image/png", dialogTitle: "แชร์หะดีษ" });
  return true;
}
