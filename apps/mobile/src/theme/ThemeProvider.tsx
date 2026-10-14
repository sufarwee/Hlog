import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useColorScheme } from "react-native";
import { LEGACY_THEME, themes, type Theme, type ThemeId } from "@hlog/core";
import { kvGet, kvSet } from "@/lib/kv";

export type ThemePref = ThemeId | "system";
/** ขนาดตัวอักษรที่ผู้ใช้เลือก (ทุกหน้ามีปุ่ม Aa) — คูณกับขนาดตัวอักษรทุกจุด */
export const FONT_STEPS = [0.9, 1, 1.12, 1.25, 1.4] as const;
interface Ctx { theme: Theme; pref: ThemePref; setPref: (p: ThemePref) => void; fontScale: number; setFontScale: (n: number) => void }
const ThemeCtx = createContext<Ctx | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const scheme = useColorScheme();
  const [pref, setPrefState] = useState<ThemePref>("system");
  const [fontScale, setScale] = useState(1);
  useEffect(() => { kvGet<ThemePref>("theme", "system").then(setPrefState); kvGet<number>("fontScale", 1).then(setScale); }, []);

  const value = useMemo<Ctx>(() => {
    const id: ThemeId = pref === "system" ? (scheme === "dark" ? "emerald" : "warm") : themes[pref as ThemeId] ? (pref as ThemeId) : (LEGACY_THEME[pref] ?? "warm");
    return { theme: themes[id], pref, setPref: (p) => { setPrefState(p); void kvSet("theme", p); },
      fontScale, setFontScale: (n) => { setScale(n); void kvSet("fontScale", n); } };
  }, [pref, scheme, fontScale]);

  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}
export function useTheme(): Ctx {
  const c = useContext(ThemeCtx);
  if (!c) throw new Error("useTheme ต้องอยู่ใต้ ThemeProvider");
  return c;
}
