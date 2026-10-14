// ฟอนต์ของแอป (D-033): ไทย/ละติน = Noto Sans Thai · อาหรับ = Amiri Quran (อักษรแบบอุษมานี สระครบ) — ทั้งคู่ OFL ใช้ฟรีเชิงพาณิชย์
import { AmiriQuran_400Regular } from "@expo-google-fonts/amiri-quran";
import { NotoSansThai_400Regular, NotoSansThai_500Medium, NotoSansThai_600SemiBold, NotoSansThai_700Bold, NotoSansThai_800ExtraBold } from "@expo-google-fonts/noto-sans-thai";
import type { TextStyle } from "react-native";

export const FONT_ASSETS = { AmiriQuran_400Regular, NotoSansThai_400Regular, NotoSansThai_500Medium, NotoSansThai_600SemiBold, NotoSansThai_700Bold, NotoSansThai_800ExtraBold };
export const AR_FONT = "AmiriQuran_400Regular";

/** น้ำหนักตัวอักษร → ชื่อฟอนต์ (ฟอนต์ที่โหลดเองต้องเลือกไฟล์ตามน้ำหนัก ไม่ใช้ fontWeight) */
export function uiFont(weight: TextStyle["fontWeight"] = "400"): string {
  const w = Number(weight === "bold" ? 700 : weight === "normal" ? 400 : weight);
  return w >= 800 ? "NotoSansThai_800ExtraBold" : w >= 700 ? "NotoSansThai_700Bold" : w >= 600 ? "NotoSansThai_600SemiBold" : w >= 500 ? "NotoSansThai_500Medium" : "NotoSansThai_400Regular";
}
