// ชุดภาพประวัติศาสตร์อิสลาม (ภาพ: Wikimedia Commons · ข้อความ: Wikipedia) — สร้างโดย scripts/fetch-history-pack.ts + build-history-index.ts
import data from "../../assets/history/history.json";
import { HISTORY_IMAGES } from "./history-images";

export type HistoryCat = "place" | "quran" | "empire" | "science" | "city" | "thai";
export interface HistoryItem {
  key: string; cat: HistoryCat; title_th: string; title_en: string;
  image: { file: string; license: string; license_url: string | null; author: string; source_url: string };
  text: { lang: string; title: string; extract: string; url: string; license: string };
  spot: Array<{ x: number; y: number; r?: number }>;
}
export const HISTORY: HistoryItem[] = (data as { items: HistoryItem[] }).items.filter((x) => HISTORY_IMAGES[x.key] != null);
export const historyImage = (key: string): number => HISTORY_IMAGES[key]!;
export const CAT_TH: Record<HistoryCat, string> = { place: "สถานที่สำคัญ", quran: "สถานที่ในอัลกุรอาน", empire: "อาณาจักรและราชวงศ์", science: "ปราชญ์และวิทยาการ", city: "เมืองมุสลิม", thai: "มุสลิมในไทย" };
