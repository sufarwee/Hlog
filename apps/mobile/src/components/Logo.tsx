// โลโก้เดโม (ชั่วคราวจนกว่าเจ้าของจะมีโลโก้จริง, D-018): หนังสือเปิด + จุดเดียว = "บันทึกหะดีษทุกวัน" · สีมาจาก theme เท่านั้น
import React from "react";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { useTheme } from "@/theme/ThemeProvider";

export function Logo({ size = 88 }: { size?: number }) {
  const { theme } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" accessibilityLabel="โลโก้ Hlog">
      <Rect x="0" y="0" width="96" height="96" rx="26" fill={theme.accent} />
      <Path d="M48 34 C40 28 28 27 20 30 L20 66 C28 63 40 64 48 70 Z" fill={theme.onAccent} />
      <Path d="M48 34 C56 28 68 27 76 30 L76 66 C68 63 56 64 48 70 Z" fill={theme.onAccent} opacity={0.82} />
      <Path d="M48 34 L48 70" stroke={theme.accent} strokeWidth="3" />
      <Circle cx="48" cy="20" r="5" fill={theme.onAccent} />
    </Svg>
  );
}
