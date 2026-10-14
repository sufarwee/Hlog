// ผืนวาดทับสไลด์ Reels: เส้นเก็บเป็นพิกัด 0-1 + "ชื่อสี" ตามธีม (ธีมเปลี่ยน สีเส้นเปลี่ยนตาม ไม่ติดค่าสีตายตัว) · แตะวาดด้วยนิ้ว/ปากกา
import React, { useMemo, useRef } from "react";
import { PanResponder, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { useTheme } from "@/theme/ThemeProvider";

export type StrokeColor = "text" | "ornament" | "accent";
export interface Stroke { c: StrokeColor; w: number; p: Array<[number, number]> }
export const parseStrokes = (json: string | null | undefined): Stroke[] => { try { const v = JSON.parse(json ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
export const serializeStrokes = (s: Stroke[]) => JSON.stringify(s.map((x) => ({ ...x, p: x.p.map(([a, b]) => [Math.round(a * 1000) / 1000, Math.round(b * 1000) / 1000]) })));

export function ReelCanvas({ width, height, strokes, editing, color, onChange, scale = 1 }: {
  width: number; height: number; strokes: Stroke[]; editing?: boolean; color?: StrokeColor; onChange?: (s: Stroke[]) => void; scale?: number;
}) {
  const { theme } = useTheme();
  const col = (c: StrokeColor) => (c === "ornament" ? theme.ornament ?? theme.accent : c === "accent" ? theme.accent : theme.text);
  const live = useRef<Stroke | null>(null);
  const base = useRef<Stroke[]>(strokes); base.current = strokes;
  const [, force] = React.useReducer((n: number) => n + 1, 0);
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => !!editing, onMoveShouldSetPanResponder: () => !!editing,
    onPanResponderGrant: (e) => { live.current = { c: color ?? "text", w: 3.5, p: [[e.nativeEvent.locationX / width, e.nativeEvent.locationY / height]] }; force(); },
    onPanResponderMove: (e) => {
      const s = live.current; if (!s) return;
      const pt: [number, number] = [e.nativeEvent.locationX / width, e.nativeEvent.locationY / height], last = s.p[s.p.length - 1]!;
      if (Math.abs(pt[0] - last[0]) + Math.abs(pt[1] - last[1]) > 0.004) { s.p.push(pt); force(); }
    },
    onPanResponderRelease: () => { const s = live.current; live.current = null; if (s && s.p.length > 1) onChange?.([...base.current, s]); else force(); },
  }), [editing, color, width, height, onChange]);
  const d = (s: Stroke) => s.p.map(([x, y], i) => `${i ? "L" : "M"}${(x * width).toFixed(1)} ${(y * height).toFixed(1)}`).join(" ");
  const all = live.current ? [...strokes, live.current] : strokes;
  return (
    <View {...(editing ? pan.panHandlers : {})} pointerEvents={editing ? "auto" : "none"} style={{ position: "absolute", left: 0, top: 0, width, height }}>
      <Svg width={width} height={height}>
        {all.map((s, i) => <Path key={i} d={d(s)} stroke={col(s.c)} strokeWidth={s.w * scale} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.9} />)}
      </Svg>
    </View>
  );
}
