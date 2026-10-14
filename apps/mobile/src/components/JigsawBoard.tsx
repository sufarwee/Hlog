// จิ๊กซอว์ชิ้นจริง (ปุ่มนูน/เว้า) ลากด้วยนิ้ว: ชิ้นกองอยู่ถาดใต้กระดาน → ลากไปวาง → ใกล้ตำแหน่งจริงแล้วล็อกเอง
// รูปร่างชิ้นมาจาก core/jigsaw.ts (ทดสอบแล้วว่าชิ้นข้างเคียงประกบกันพอดี) · ภาพตัดด้วย ClipPath ของ react-native-svg
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Image, PanResponder, View } from "react-native";
import Svg, { ClipPath, Defs, Image as SvgImage, Path } from "react-native-svg";
import { buildJigsaw, scatter, snaps } from "@hlog/core";
import { useTheme } from "@/theme/ThemeProvider";

export function JigsawBoard({ source, grid, size, seed, peek, onSolved, onProgress }: {
  source: number; grid: number; size: number; seed: number; peek: boolean; onSolved: () => void; onProgress?: (done: number, total: number) => void;
}) {
  const { theme } = useTheme();
  const pieces = useMemo(() => buildJigsaw(grid, seed), [grid, seed]);
  const gap = 12, trayH = Math.round(size * 0.62), total = size + gap + trayH;
  const pos = useRef(pieces.map(() => new Animated.ValueXY())).current;
  const cur = useRef(pieces.map(() => ({ x: 0, y: 0 }))).current;
  const locked = useRef<boolean[]>(pieces.map(() => false));
  const [z, setZ] = useState<number[]>(() => pieces.map(() => 1));
  const zTop = useRef(1);
  const [count, setCount] = useState(0);

  useEffect(() => {
    const sc = scatter(pieces.length, seed + 5);
    pieces.forEach((p, i) => {
      const pw = p.box.w * size, ph = p.box.h * size;
      const x = sc[i]!.x * Math.max(0, size - pw), y = size + gap + sc[i]!.y * Math.max(0, trayH - ph);
      cur[i] = { x, y }; pos[i]!.setValue({ x, y }); locked.current[i] = false;
    });
    setCount(0); setZ(pieces.map(() => 1)); zTop.current = 1;
  }, [pieces, size, seed, trayH, pos, cur]);

  useEffect(() => { onProgress?.(count, pieces.length); if (count === pieces.length && count > 0) onSolved(); }, [count, pieces.length]);   // eslint-disable-line react-hooks/exhaustive-deps

  // เฉพาะ build ถ่ายภาพทดสอบ (EXPO_PUBLIC_E2E=1): วางทุกชิ้น (เว้น n ชิ้นสุดท้าย) ลงตำแหน่งจริงด้วยโค้ดล็อกเดียวกับของจริง เพื่อตรวจว่าชิ้นตัดภาพถูกและประกบสนิท
  useEffect(() => {
    if (process.env.EXPO_PUBLIC_E2E !== "1" || typeof window === "undefined") return;
    (window as any).__hlogJigsawPlace = (leave = 0) => {
      pieces.forEach((p, i) => { if (i >= pieces.length - leave || locked.current[i]) return; locked.current[i] = true; cur[i] = { x: p.box.x * size, y: p.box.y * size }; pos[i]!.setValue(cur[i]!); });
      setZ(pieces.map((_, i) => (locked.current[i] ? 0 : 1))); setCount(locked.current.filter(Boolean).length);
    };
    return () => { delete (window as any).__hlogJigsawPlace; };
  });

  const pans = useMemo(() => pieces.map((p, i) => PanResponder.create({
    onStartShouldSetPanResponder: () => !locked.current[i],
    onPanResponderGrant: () => { pos[i]!.setOffset(cur[i]!); pos[i]!.setValue({ x: 0, y: 0 }); zTop.current += 1; setZ((a) => { const n = [...a]; n[i] = zTop.current; return n; }); },
    onPanResponderMove: Animated.event([null, { dx: pos[i]!.x, dy: pos[i]!.y }], { useNativeDriver: false }),
    onPanResponderRelease: (_, g) => {
      pos[i]!.flattenOffset();
      let x = cur[i]!.x + g.dx, y = cur[i]!.y + g.dy;
      x = Math.min(Math.max(x, -p.box.w * size * 0.3), size - p.box.w * size * 0.7); y = Math.min(Math.max(y, -p.box.h * size * 0.3), total - p.box.h * size * 0.7);   // ไม่ให้ชิ้นหลุดพื้นที่เล่น
      const tx = p.box.x * size, ty = p.box.y * size;
      if (snaps(x / size, y / size, { x: tx / size, y: ty / size }, grid)) {
        locked.current[i] = true; cur[i] = { x: tx, y: ty };
        Animated.spring(pos[i]!, { toValue: { x: tx, y: ty }, useNativeDriver: false, bounciness: 6 }).start();
        setZ((a) => { const n = [...a]; n[i] = 0; return n; }); setCount((c) => c + 1);
      } else { cur[i] = { x, y }; pos[i]!.setValue({ x, y }); }
    },
  })), [pieces, size, grid, total, pos, cur]);

  return (
    <View style={{ width: size, height: total }} accessibilityLabel={`จิ๊กซอว์ ${pieces.length} ชิ้น วางแล้ว ${count} ชิ้น`}>
      {/* กระดาน: ภาพจางเป็นแนวทาง */}
      <View style={{ width: size, height: size, borderRadius: 14, overflow: "hidden", borderWidth: 1, borderColor: theme.line, backgroundColor: theme.surface }}>
        <Image source={source} style={{ width: size, height: size, opacity: peek ? 1 : 0.14 }} />
      </View>
      {/* ถาดชิ้นส่วน */}
      <View style={{ position: "absolute", left: 0, top: size + gap, width: size, height: trayH, borderRadius: 14, borderWidth: 1, borderStyle: "dashed", borderColor: theme.line }} pointerEvents="none" />
      {pieces.map((p, i) => {
        const pw = p.box.w * size, ph = p.box.h * size, id = `jp${grid}-${i}`;
        return (
          <Animated.View key={p.id} {...pans[i]!.panHandlers} accessibilityLabel={`ชิ้นที่ ${i + 1}`}
            style={{ position: "absolute", left: 0, top: 0, width: pw, height: ph, zIndex: z[i], transform: pos[i]!.getTranslateTransform() }}>
            <Svg width={pw} height={ph} viewBox={`${p.box.x} ${p.box.y} ${p.box.w} ${p.box.h}`}>
              <Defs><ClipPath id={id}><Path d={p.path} /></ClipPath></Defs>
              <SvgImage href={source} x={0} y={0} width={1} height={1} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id})`} />
              <Path d={p.path} fill="none" stroke="rgba(0,0,0,0.45)" strokeWidth={0.004} />
              <Path d={p.path} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth={0.0018} />
            </Svg>
          </Animated.View>
        );
      })}
    </View>
  );
}
