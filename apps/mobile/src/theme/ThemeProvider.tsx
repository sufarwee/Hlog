import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useColorScheme } from "react-native";
import { LEGACY_THEME, readerThemes, themes, type ReaderThemeId, type Theme, type ThemeId } from "@hlog/core";
import { kvGet, kvSet } from "@/lib/kv";

export type ThemePref = ThemeId | "system";
/** ขนาดตัวอักษรในแอป (ปุ่ม Aa แบบเลื่อน) — คูณต่อจากขนาดตัวอักษรของระบบ (Dynamic Type / font scale) */
export const FONT_MIN = 0.85, FONT_MAX = 1.5;
interface Ctx { theme: Theme; pref: ThemePref; setPref: (p: ThemePref) => void; fontScale: number; setFontScale: (n: number) => void }
const ThemeCtx = createContext<Ctx | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const scheme = useColorScheme();
  const [pref, setPrefState] = useState<ThemePref>("system");
  const [fontScale, setScale] = useState(1);
  useEffect(() => { kvGet<ThemePref>("theme", "system").then(setPrefState); kvGet<number>("fontScale", 1).then((n) => setScale(Math.min(FONT_MAX, Math.max(FONT_MIN, Number(n) || 1)))); }, []);

  const value = useMemo<Ctx>(() => {
    const id: ThemeId = pref === "system" ? (scheme === "dark" ? "emerald" : "warm") : themes[pref as ThemeId] ? (pref as ThemeId) : (LEGACY_THEME[pref] ?? "warm");
    return { theme: themes[id], pref, setPref: (p) => { setPrefState(p); void kvSet("theme", p); },
      fontScale, setFontScale: (n) => { const v = Math.min(FONT_MAX, Math.max(FONT_MIN, n)); setScale(v); void kvSet("fontScale", Math.round(v * 100) / 100); } };
  }, [pref, scheme, fontScale]);

  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}
export function useTheme(): Ctx {
  const c = useContext(ThemeCtx);
  if (!c) throw new Error("useTheme ต้องอยู่ใต้ ThemeProvider");
  return c;
}

/** โหมดอ่าน: หน้าอ่านเลือกธีมของตัวเองได้ (ตามธีมแอป / สว่าง / ซีเปีย / หรี่แสง / มืด) โดยไม่เปลี่ยนธีมทั้งแอป */
export type ReadMode = "auto" | ReaderThemeId | "dark";
export const READ_MODES: Array<{ id: ReadMode; th: string }> = [
  { id: "auto", th: "ตามธีม" }, { id: "bright", th: "สว่าง" }, { id: "sepia", th: "ซีเปีย" }, { id: "dim", th: "หรี่แสง" }, { id: "dark", th: "มืด" },
];
export function themeForReadMode(m: ReadMode): Theme | null {
  return m === "auto" ? null : m === "dark" ? themes.emerald : readerThemes[m] ?? null;
}
export function ThemeOverride({ theme, children }: { theme: Theme | null; children: React.ReactNode }) {
  const base = useTheme();
  const value = useMemo(() => (theme ? { ...base, theme } : base), [base, theme]);
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}
export function useReadMode(): [ReadMode, (m: ReadMode) => void] {
  const [mode, setMode] = useState<ReadMode>("auto");
  useEffect(() => { void kvGet<ReadMode>("readMode", "auto").then(setMode); }, []);
  return [mode, (m) => { setMode(m); void kvSet("readMode", m); }];
}
