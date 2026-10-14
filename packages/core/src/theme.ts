// Design tokens กลาง (mobile + web ใช้ร่วม) — กฎ 60:30:10
//   60% = bg      พื้นหลังหลัก (พื้นที่ส่วนใหญ่ของหน้าจอ)
//   30% = surface การ์ด / แถบ / ส่วนรอง
//   10% = accent  ปุ่มหลัก ลิงก์ badge สิ่งที่ต้องการให้เห็น "สีเดียวเท่านั้น"
// text/line/ok/warn เป็นสีหน้าที่ (ไม่นับในสัดส่วน)
export type ThemeId = "warm" | "emerald" | "glass" | "glassDark";
/** ธีมเก่า (v1) → ธีมใหม่ เพื่อค่าที่ผู้ใช้เคยเลือกไว้ไม่พัง */
export const LEGACY_THEME: Record<string, ThemeId> = { paper: "warm", mint: "warm", sand: "warm", night: "emerald", forest: "emerald", ink: "emerald" };

export type ReaderThemeId = "bright" | "sepia" | "dim";

export interface Theme {
  id: ThemeId | ReaderThemeId;
  name: { th: string; en: string };
  mode: "light" | "dark";
  bg: string;        // 60
  surface: string;   // 30
  accent: string;    // 10
  onAccent: string;  // ตัวอักษรบนปุ่ม accent
  text: string;
  textMuted: string;
  line: string;
  ok: string;        // sahih / verified
  warn: string;      // daif / auto-sub / คำแปลยังไม่ตรวจ
  notice: string;    // แถบเตือนสีเด่น (แดง) — ใช้ "ควรเรียนจากภาษาอาหรับเป็นหลัก" เท่านั้น ห้ามใช้ตกแต่ง
  onNotice: string;  // ตัวอักษรบนแถบ notice
  /** พื้นหลังไล่สี (บน→ล่าง) — ไม่มี = ใช้ bg สีเดียว · bg ยังเป็นสีที่ใช้ตรวจ contrast */
  bgGradient?: readonly [string, string];
  /** ธีมกระจกแบบ iPhone: การ์ด/แถบเมนูเป็นกระจกฝ้า (BlurView) ทับพื้นหลังไล่สี */
  glass?: { tint: "light" | "dark"; intensity: number; overlay: string; border: string };
  /** สีลายประดับ (กรอบหัวคัมภีร์ วงเลขหะดีษ) — อยู่ในกลุ่ม 10% เดียวกับ accent */
  ornament?: string;
}

// ชุดธีม v2 (D-033, docs/design/ui-v2-brief.md) — 60 พื้นหลัง · 30 การ์ด · 10 accent · ทอง = ลายประดับเท่านั้น
export const themes: Record<ThemeId, Theme> = {
  warm: { id: "warm", name: { th: "อบอุ่น", en: "Warm" }, mode: "light",
    bg: "#F6F0E6", surface: "#FFFCF6", accent: "#1E5B47", onAccent: "#FFFFFF",
    text: "#1E1912", textMuted: "#675C4C", line: "#E7DCCB", ok: "#1E5B47", warn: "#8A5300",
    notice: "#9B1C14", onNotice: "#FFFFFF", bgGradient: ["#FBF7F0", "#F0E6D6"], ornament: "#B4883C" },
  emerald: { id: "emerald", name: { th: "มืด", en: "Dark" }, mode: "dark",
    bg: "#0F1F1B", surface: "#192E28", accent: "#93D9B3", onAccent: "#0A1C16",
    text: "#F5F0E6", textMuted: "#B9B2A4", line: "#2C443D", ok: "#93D9B3", warn: "#F0C25A",
    notice: "#FF8A80", onNotice: "#2B0A07", bgGradient: ["#173A31", "#0B1714"], ornament: "#D6B26E" },
  glass: { id: "glass", name: { th: "กระจก", en: "Glass" }, mode: "light",
    bg: "#EFE7D9", surface: "#FFFCF6", accent: "#1E5B47", onAccent: "#FFFFFF",
    text: "#1E1912", textMuted: "#5F5546", line: "#E2D6C3", ok: "#1E5B47", warn: "#7A4A00",
    notice: "#9B1C14", onNotice: "#FFFFFF", bgGradient: ["#EADFC9", "#CFE2D6"],
    glass: { tint: "light", intensity: 55, overlay: "rgba(255,252,246,0.55)", border: "rgba(255,255,255,0.8)" }, ornament: "#B4883C" },
  glassDark: { id: "glassDark", name: { th: "กระจกมืด", en: "Glass Dark" }, mode: "dark",
    bg: "#101B18", surface: "#1C2B27", accent: "#93D9B3", onAccent: "#0A1C16",
    text: "#F5F0E6", textMuted: "#B6AFA1", line: "#2F423C", ok: "#93D9B3", warn: "#F0C25A",
    notice: "#FF8A80", onNotice: "#2B0A07", bgGradient: ["#1F4339", "#14100C"],
    glass: { tint: "dark", intensity: 40, overlay: "rgba(24,38,34,0.45)", border: "rgba(255,255,255,0.14)" }, ornament: "#D6B26E" },
};

/** โหมดอ่าน (ใช้เฉพาะหน้าอ่านหะดีษ/หนังสือ — ไม่ใช่ธีมของทั้งแอป) · ทุกตัวผ่านเทสต์ contrast เหมือนธีมหลัก */
export const readerThemes: Record<ReaderThemeId, Theme> = {
  bright: { id: "bright", name: { th: "สว่าง", en: "Bright" }, mode: "light",
    bg: "#FFFFFF", surface: "#F3F3F0", accent: "#1E5B47", onAccent: "#FFFFFF",
    text: "#111111", textMuted: "#55554F", line: "#E2E2DC", ok: "#1E5B47", warn: "#7A4A00",
    notice: "#9B1C14", onNotice: "#FFFFFF", ornament: "#A57C2E" },
  sepia: { id: "sepia", name: { th: "ซีเปีย", en: "Sepia" }, mode: "light",
    bg: "#F2E8D0", surface: "#FAF3E1", accent: "#1E5B47", onAccent: "#FFFFFF",
    text: "#33291A", textMuted: "#64553A", line: "#DDCFAE", ok: "#1E5B47", warn: "#7A4A00",
    notice: "#9B1C14", onNotice: "#FFFFFF", ornament: "#9C7425" },
  dim: { id: "dim", name: { th: "หรี่แสง", en: "Dim" }, mode: "dark",
    bg: "#25231E", surface: "#2F2C26", accent: "#9ED8B5", onAccent: "#10241B",
    text: "#E8E1D0", textMuted: "#B5AD9A", line: "#433F36", ok: "#9ED8B5", warn: "#F0C25A",
    notice: "#FF8A80", onNotice: "#2B0A07", ornament: "#D6B26E" },
};
export const readerThemeList = Object.values(readerThemes);

export const defaultTheme: ThemeId = "warm";
export const themeList = Object.values(themes);

// ---- contrast (WCAG) ใช้ตรวจ token ใน test ----
const lin = (c: number) => (c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
export function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
}
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}
