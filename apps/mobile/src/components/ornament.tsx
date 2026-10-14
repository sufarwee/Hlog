// ลายประดับ (สีทอง theme.ornament — กลุ่ม 10%) : กรอบหัวคัมภีร์ + วงประดับเลขหะดีษ · เรขาคณิตล้วน ไม่มีรูปคน/สัตว์
import React from "react";
import { Text, View } from "react-native";
import { uiFont } from "@/theme/fonts";
import Svg, { Path, Polygon, Rect } from "react-native-svg";
import { useTheme } from "@/theme/ThemeProvider";
import { Ar, T } from "@/components/ui";

/** วงดาว 8 แฉก + เลขกลางวง (คล้ายเครื่องหมายท้ายอายะฮ์ในภาพอ้างอิง) */
export function Medallion({ n, size = 60 }: { n: string; size?: number }) {
  const { theme } = useTheme();
  const c = theme.ornament ?? theme.accent, s = size, h = s / 2, r = s * 0.36;
  const sq = (rot: number) => {
    const pts: string[] = [];
    for (let k = 0; k < 4; k++) { const a = (Math.PI / 2) * k + rot; pts.push(`${h + r * Math.cos(a)},${h + r * Math.sin(a)}`); }
    return pts.join(" ");
  };
  const digits = n.length;
  return (
    <View style={{ width: s, height: s, alignItems: "center", justifyContent: "center" }} accessibilityLabel={`หะดีษที่ ${n}`}>
      <Svg width={s} height={s} style={{ position: "absolute" }}>
        <Polygon points={sq(Math.PI / 4)} fill="none" stroke={c} strokeWidth={1.6} />
        <Polygon points={sq(0)} fill="none" stroke={c} strokeWidth={1.6} />
      </Svg>
      <Text style={{ color: theme.text, fontFamily: uiFont("700"), fontSize: digits > 3 ? 11 : 13 }}>{n}</Text>
    </View>
  );
}

/** กรอบหัวคัมภีร์: ชื่ออาหรับตัวใหญ่ในกรอบสองชั้น + ลายข้าวหลามตัดสองข้าง + ชื่อไทยใต้กรอบ */
export function TitleFrame({ ar, th }: { ar: string; th: string }) {
  const { theme } = useTheme();
  const c = theme.ornament ?? theme.accent;
  const diamond = (x: number) => `M${x} 43 L${x + 9} 34 L${x + 18} 43 L${x + 9} 52 Z`;
  return (
    <View style={{ alignItems: "center", gap: 4 }}>
      <View style={{ width: "100%", maxWidth: 420, height: 64, justifyContent: "center" }}>
        <Svg width="100%" height="64" viewBox="0 0 340 86" preserveAspectRatio="none" style={{ position: "absolute" }}>
          <Rect x="1" y="1" width="338" height="84" rx="18" fill="none" stroke={c} strokeWidth="1.4" />
          <Rect x="7" y="7" width="326" height="72" rx="14" fill="none" stroke={c} strokeWidth="0.8" opacity={0.6} />
          <Path d={diamond(16)} fill={c} opacity={0.85} />
          <Path d={diamond(306)} fill={c} opacity={0.85} />
          <Path d="M40 43 H70 M270 43 H300" stroke={c} strokeWidth="1" opacity={0.7} />
        </Svg>
        <Ar size={22} center style={{ lineHeight: 40 }}>{ar}</Ar>
      </View>
      <T size={13} muted weight="600">{th}</T>
    </View>
  );
}

/** หัวคัมภีร์แบบกะทัดรัด: ชื่อไทยซ้าย · ชื่ออาหรับขวา (คนละบล็อก) + เส้นทองบางมีข้าวหลามตัดกลาง — สูงรวม ~48 (แทนกรอบใหญ่) */
export function CollectionHeader({ ar, th }: { ar: string; th: string }) {
  const { theme } = useTheme();
  const c = theme.ornament ?? theme.accent;
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={th} style={{ gap: 6 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <T size={15} weight="700" numberOfLines={1} style={{ flexShrink: 1 }}>{th}</T>
        <View style={{ flex: 1 }}><Ar size={20} style={{ lineHeight: 34 }} >{ar}</Ar></View>
      </View>
      <Svg width="100%" height="10" viewBox="0 0 300 10" preserveAspectRatio="none">
        <Path d="M0 5 H138 M162 5 H300" stroke={c} strokeWidth="1" opacity={0.7} />
        <Path d="M150 0 L156 5 L150 10 L144 5 Z" fill={c} />
      </Svg>
    </View>
  );
}
