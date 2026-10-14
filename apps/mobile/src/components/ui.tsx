// component พื้นฐาน — สีทั้งหมดมาจาก theme token (60:30:10) ห้ามใส่ hex ตรงๆ ที่นี่หรือในหน้าจอ
// UI v2 (D-033) + แก้ตาม audit 2026-10-15: ขนาดแตะ ≥44/48 · blur เฉพาะพื้นผิวที่ลอย · หัวจอแยกตาม OS · อาหรับมีภาษาให้โปรแกรมอ่านหน้าจอ
import React from "react";
import { Modal, Platform, Pressable, StyleSheet, Text, View, type TextStyle, type ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import Slider from "@react-native-community/slider";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { brand, disclaimer, type DisclaimerLevel } from "@hlog/core";
import { FONT_MAX, FONT_MIN, useTheme } from "@/theme/ThemeProvider";
import { AR_FONT, uiFont } from "@/theme/fonts";

/** ขนาดแตะขั้นต่ำตามระบบ: iOS 44pt · Android 48dp */
export const MIN_TOUCH = Platform.OS === "android" ? 48 : 44;
/** พื้นที่ว่างท้ายหน้าที่มีแถบเมนูลอย (แถบสูง ~68 + ระยะลอย) */
export const TAB_SPACE = 120;
/** ความกว้างเนื้อหาสูงสุดบนแท็บเล็ต/จอกว้าง (เนื้อหากึ่งกลาง ไม่ยืดเต็มจอ) */
export const CONTENT_MAX = 720;
/** ตัวอักษรของปุ่ม/ป้ายที่มีความสูงจำกัด — ยอมให้ระบบขยายได้ไม่เกินนี้ */
const CAP = 1.25;

export function Backdrop() {
  const { theme } = useTheme();
  return theme.bgGradient
    ? <LinearGradient colors={theme.bgGradient as [string, string]} style={StyleSheet.absoluteFill} />
    : <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.bg }]} />;
}

export function Screen({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return (
    <View style={{ flex: 1 }}>
      <Backdrop />
      <SafeAreaView style={[{ flex: 1, width: "100%", maxWidth: CONTENT_MAX, alignSelf: "center" }, style]} edges={["top", "left", "right"]}>{children}</SafeAreaView>
    </View>
  );
}

export function T({ children, size = 17, weight = "400", muted, style, ...rest }:
  { children: React.ReactNode; size?: number; weight?: TextStyle["fontWeight"]; muted?: boolean; style?: TextStyle | TextStyle[] } & React.ComponentProps<typeof Text>) {
  const { theme, fontScale } = useTheme();
  const px = size * fontScale;
  return <Text {...rest} style={[{ color: muted ? theme.textMuted : theme.text, fontSize: px, fontFamily: uiFont(weight), lineHeight: Math.round(px * 1.55) }, style as TextStyle]}>{children}</Text>;
}

/** ข้อความอาหรับ: บล็อกของตัวเองเสมอ (D-026) · ฟอนต์อุษมานี · ขวา→ซ้าย · บอกภาษาให้ VoiceOver เพื่อใช้เสียงอาหรับ */
export function Ar({ children, size = 30, style, center }: { children: React.ReactNode; size?: number; style?: TextStyle; center?: boolean }) {
  const { theme, fontScale } = useTheme();
  const px = size * fontScale;
  return <Text selectable accessibilityLanguage="ar" style={[{ color: theme.text, fontFamily: AR_FONT, fontSize: px, lineHeight: Math.round(px * 2.05), textAlign: center ? "center" : "right", writingDirection: "rtl" }, style]}>{children}</Text>;
}

/** ไอคอนตกแต่ง: ซ่อนจากโปรแกรมอ่านหน้าจอ (ไม่ให้อ่านชื่อไอคอนออกมา) */
export function DecoIcon({ name, size = 20, color }: { name: keyof typeof Ionicons.glyphMap; size?: number; color: string }) {
  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Ionicons name={name} size={size} color={color} /></View>;
}

/** wordmark ชั่วคราวจนกว่าจะมีโลโก้ (D-018): ตัวอักษร + จุดสี accent 1 จุด */
export function Wordmark({ size = 44 }: { size?: number }) {
  const { theme } = useTheme();
  return (
    <Text accessibilityRole="header" style={{ fontSize: size, fontFamily: uiFont("800"), color: theme.text, letterSpacing: -1 }}>
      {brand.logo.text}<Text style={{ color: theme.accent }}>.</Text>
    </Text>
  );
}

/** พื้นผิวการ์ด: ธีมกระจก = ฝ้าโปร่งแสง · ใส่ `blur` เฉพาะพื้นผิวที่ลอยทับเนื้อหา (แถบเมนู แผ่นล่าง) — blur ทุกการ์ดทำให้เครื่องช้า (audit P2) */
export function Surface({ children, style, radius = 22, blur }: { children?: React.ReactNode; style?: ViewStyle | ViewStyle[]; radius?: number; blur?: boolean }) {
  const { theme } = useTheme();
  if (theme.glass) {
    return (
      <View style={[{ borderRadius: radius, overflow: "hidden", borderWidth: 1, borderColor: theme.glass.border }, style as ViewStyle]}>
        {blur && <BlurView intensity={theme.glass.intensity} tint={theme.glass.tint} experimentalBlurMethod="dimezisBlurViewSdk31Plus" style={StyleSheet.absoluteFill} />}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.glass.overlay }]} />
        {children}
      </View>
    );
  }
  return <View style={[{ backgroundColor: theme.surface, borderColor: theme.line, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius }, style as ViewStyle]}>{children}</View>;
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <Surface style={[{ padding: 18 }, style ?? {}]}>{children}</Surface>;
}

type Variant = "primary" | "secondary" | "text";
export function Button({ title, onPress, variant = "secondary", disabled, busy, icon, compact }:
  { title: string; onPress: () => void; variant?: Variant; disabled?: boolean; busy?: boolean; icon?: keyof typeof Ionicons.glyphMap; compact?: boolean }) {
  const { theme } = useTheme();
  const isPrimary = variant === "primary", isText = variant === "text";
  const color = isPrimary ? theme.onAccent : isText ? theme.textMuted : theme.text;
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: !!disabled || !!busy, busy: !!busy }}
      onPress={onPress} disabled={disabled || busy}
      android_ripple={{ color: theme.accent + "33", borderless: false }}
      style={({ pressed }) => [
        s.btn,
        isPrimary && { backgroundColor: theme.accent, borderColor: theme.accent },
        variant === "secondary" && { backgroundColor: theme.glass ? theme.glass.overlay : "transparent", borderColor: theme.glass ? theme.glass.border : theme.line },
        isText && { backgroundColor: "transparent", borderColor: "transparent", minHeight: MIN_TOUCH, paddingHorizontal: 8 },
        compact && { paddingHorizontal: 10, gap: 6 },
        (pressed || busy) && { opacity: 0.7, transform: [{ scale: 0.98 }] }, disabled && { opacity: 0.4 },
      ]}>
      {icon ? <DecoIcon name={icon} size={compact ? 17 : 20} color={color} /> : null}
      <Text numberOfLines={1} maxFontSizeMultiplier={CAP} style={{ fontSize: compact ? 14 : 16, fontFamily: uiFont("600"), color }}>{busy ? "…" : title}</Text>
    </Pressable>
  );
}

/** ปุ่มไอคอนในหัวจอ: iOS = ปุ่มกลมกระจก · Android = ปุ่มไอคอนเรียบ (Material) */
export function IconButton({ icon, onPress, label }: { icon: keyof typeof Ionicons.glyphMap; onPress: () => void; label: string }) {
  const { theme } = useTheme();
  if (Platform.OS === "android") {
    return (
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} android_ripple={{ color: theme.accent + "33", radius: 24 }}
        style={{ width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: 24, alignItems: "center", justifyContent: "center" }}>
        <DecoIcon name={icon} size={24} color={theme.text} />
      </Pressable>
    );
  }
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={6}>
      {({ pressed }) => (
        <Surface radius={24} style={{ width: 48, height: 48, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.7 : 1 }}>
          <DecoIcon name={icon} size={22} color={theme.text} />
        </Surface>
      )}
    </Pressable>
  );
}

/** หัวจอ: iOS = ปุ่มกลับกลมซ้าย + ชื่อกึ่งกลาง · Android = ลูกศรกลับ + ชื่อชิดซ้าย (top app bar) · ปุ่มขวา + Aa */
export function HeaderBar({ title, right, onBack }: { title?: string; right?: React.ReactNode; onBack?: () => void }) {
  const router = useRouter();
  const android = Platform.OS === "android";
  const back = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace("/read")));
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 56 }}>
      <IconButton icon={android ? "arrow-back" : "chevron-back"} label="กลับ" onPress={back} />
      <T size={android ? 20 : 18} weight={android ? "600" : "700"} numberOfLines={1} accessibilityRole="header"
        style={{ flex: 1, textAlign: android ? "left" : "center", marginHorizontal: 8 }}>{title ?? ""}</T>
      <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>{right}<FontSizeButton /></View>
    </View>
  );
}

/** ปุ่ม Aa: เปิดแผ่นปรับขนาดตัวอักษรแบบเลื่อน (ต่อเนื่อง) — ทำงานต่อจากขนาดตัวอักษรของระบบ */
export function FontSizeButton() {
  const { theme, fontScale, setFontScale } = useTheme();
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <IconButton icon="text" label="ปรับขนาดตัวอักษร" onPress={() => setOpen(true)} />
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)} statusBarTranslucent>
        <Pressable accessibilityLabel="ปิด" style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.35)", justifyContent: "flex-end" }} onPress={() => setOpen(false)}>
          <Pressable accessible={false} onPress={() => {}}>
            <Surface blur radius={28} style={{ margin: 12, padding: 20, gap: 14, alignSelf: "center", width: "100%", maxWidth: 560 }}>
              <T size={17} weight="700">ขนาดตัวอักษร</T>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <T size={13} weight="700" muted>ก</T>
                <Slider style={{ flex: 1, height: 44 }} minimumValue={FONT_MIN} maximumValue={FONT_MAX} step={0.01} value={fontScale}
                  onValueChange={setFontScale} minimumTrackTintColor={theme.accent} maximumTrackTintColor={theme.line} thumbTintColor={theme.accent}
                  accessibilityLabel="ขนาดตัวอักษร" accessibilityValue={{ min: 85, max: 150, now: Math.round(fontScale * 100), text: `${Math.round(fontScale * 100)} เปอร์เซ็นต์` }} />
                <T size={24} weight="700" muted>ก</T>
              </View>
              <T size={13} muted style={{ textAlign: "center" }}>{Math.round(fontScale * 100)}% · ต่อจากขนาดตัวอักษรที่ตั้งไว้ในเครื่อง</T>
              <T size={16}>แท้จริงการงานทั้งหลายขึ้นอยู่กับเจตนา</T>
              <Ar size={24}>إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ</Ar>
              <View style={{ flexDirection: "row", gap: 10 }}>
                <View style={{ flex: 1 }}><Button title="ค่าเริ่มต้น" onPress={() => setFontScale(1)} /></View>
                <View style={{ flex: 1 }}><Button title="เสร็จ" variant="primary" onPress={() => setOpen(false)} /></View>
              </View>
            </Surface>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

/** หัวหน้าแท็บ: ชื่อใหญ่ + คำอธิบายสั้น + ปุ่ม Aa */
export function PageTitle({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: 4 }}>
      <View style={{ flex: 1 }}>
        <T size={30} weight="800" accessibilityRole="header" style={{ letterSpacing: -0.5 }}>{title}</T>
        {subtitle ? <T size={14} muted>{subtitle}</T> : null}
      </View>
      {right}
      <FontSizeButton />
    </View>
  );
}

/** แถบเตือนแดง "ควรศึกษาจากภาษาอาหรับเป็นหลัก" (D-017) — ปิดไม่ได้ ข้อความมาจาก core.disclaimer() เท่านั้น */
export function NoticeBanner({ level = "soft", lang = "th", compact }: { level?: DisclaimerLevel; lang?: "th" | "en"; compact?: boolean }) {
  const { theme } = useTheme();
  const d = disclaimer(level, lang);
  if (compact) return (
    <View accessibilityRole="alert" style={{ backgroundColor: theme.notice, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12, flexDirection: "row", gap: 6, alignItems: "center", alignSelf: "flex-start" }}>
      <DecoIcon name="alert-circle" size={15} color={theme.onNotice} />
      <Text style={{ color: theme.onNotice, fontSize: 13, fontFamily: uiFont("600") }}>{d.banner.body}</Text>
    </View>
  );
  return (
    <View accessibilityRole="alert" style={{ backgroundColor: theme.notice, borderRadius: 18, padding: 14, flexDirection: "row", gap: 10 }}>
      <DecoIcon name="alert-circle" size={22} color={theme.onNotice} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: theme.onNotice, fontSize: 15, fontFamily: uiFont("700"), lineHeight: 22 }}>{d.banner.title}</Text>
        <Text style={{ color: theme.onNotice, fontSize: 15, fontFamily: uiFont("400"), lineHeight: 22 }}>{d.banner.body}</Text>
      </View>
    </View>
  );
}

/** ตัวเลือกคำตอบ: idle → (เมื่อตอบแล้ว) right = เขียว, wrong = อำพัน, dim = จาง — สีสถานะเดียวกับทั้งแอป (ok/warn) */
export function Option({ title, state = "idle", onPress, disabled, badge }: { title: string; state?: "idle" | "right" | "wrong" | "dim"; onPress: () => void; disabled?: boolean; badge?: string }) {
  const { theme, fontScale } = useTheme();
  const color = state === "right" ? theme.ok : state === "wrong" ? theme.warn : theme.glass ? theme.glass.border : theme.line;
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={`${badge ? badge + " " : ""}${title}`}
      accessibilityState={{ disabled: !!disabled, selected: state === "right" || state === "wrong" }}
      style={({ pressed }) => [{ opacity: state === "dim" ? 0.45 : pressed ? 0.7 : 1 }]}>
      <Surface radius={18} style={[s.option, { borderColor: color, borderWidth: state === "right" || state === "wrong" ? 2.5 : 1 }]}>
        {badge ? <View style={{ width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: color === theme.line ? theme.textMuted : color, alignItems: "center", justifyContent: "center" }}><Text style={{ color: theme.textMuted, fontFamily: uiFont("700"), fontSize: 14 }}>{badge}</Text></View> : null}
        <Text style={{ flex: 1, color: theme.text, fontSize: 16 * fontScale, lineHeight: 16 * fontScale * 1.45, fontFamily: uiFont(state === "idle" ? "500" : "700") }}>{title}</Text>
        {state === "right" ? <DecoIcon name="checkmark-circle" size={24} color={theme.ok} /> : state === "wrong" ? <DecoIcon name="close-circle" size={24} color={theme.warn} /> : null}
      </Surface>
    </Pressable>
  );
}

/** chip เลือกตัวเลือก (ภาษา/โหมด) — สูงตามขั้นต่ำของระบบ */
export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const { theme } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityLabel={label} accessibilityState={{ selected }}
      style={[s.chip, { borderColor: selected ? theme.accent : theme.glass ? theme.glass.border : theme.line, backgroundColor: selected ? theme.accent : theme.glass ? theme.glass.overlay : "transparent" }]}>
      <Text maxFontSizeMultiplier={CAP} style={{ color: selected ? theme.onAccent : theme.text, fontSize: 15, fontFamily: uiFont(selected ? "700" : "500") }}>{label}</Text>
    </Pressable>
  );
}

/** ป้ายทรงแคปซูล (เช่น "บุคอรี 6114") */
export function Pill({ children, icon }: { children: React.ReactNode; icon?: keyof typeof Ionicons.glyphMap }) {
  const { theme } = useTheme();
  return (
    <Surface radius={999} style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 6, alignSelf: "flex-start" }}>
      {icon ? <DecoIcon name={icon} size={15} color={theme.textMuted} /> : null}
      <Text style={{ color: theme.textMuted, fontSize: 14, fontFamily: uiFont("600") }}>{children}</Text>
    </Surface>
  );
}

const s = StyleSheet.create({
  btn: { minHeight: Platform.OS === "android" ? 52 : 52, borderRadius: 999, borderWidth: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 22, flexDirection: "row", gap: 8 },
  option: { minHeight: 52, paddingHorizontal: 14, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 8 },
  chip: { minHeight: Platform.OS === "android" ? 48 : 44, borderRadius: 999, borderWidth: 1, paddingHorizontal: 16, alignItems: "center", justifyContent: "center" },
});
