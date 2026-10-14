// การ์ดภาพสำหรับแชร์ (วาดนอกจอแล้วจับภาพ) — ธีมอบอุ่นคงที่ ไม่ขึ้นกับธีมของผู้ใช้ · ข้อความยาวย่อและบอกว่าอ่านต่อใน Hlog
import React, { forwardRef } from "react";
import { Text, View } from "react-native";
import type { HadithView } from "@hlog/core";
import { themes } from "@hlog/core";
import { AR_FONT, uiFont } from "@/theme/fonts";
import { noticeText, refLine, shareTranslation } from "@/lib/share";

const T = themes.warm;
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n).trimEnd() + " …" : s);

export const ShareCard = forwardRef<View, { h: HadithView }>(function ShareCard({ h }, ref) {
  const tr = shareTranslation(h);
  const ar = clip(h.matnAr ?? h.textAr, 360);
  const long = (h.matnAr ?? h.textAr).length > 360 || (tr?.text.length ?? 0) > 420;
  return (
    <View ref={ref} collapsable={false} style={{ width: 720, backgroundColor: T.bg, padding: 28 }}>
      <View style={{ backgroundColor: T.surface, borderRadius: 28, borderWidth: 2, borderColor: T.ornament, padding: 32, gap: 22 }}>
        <Text style={{ fontFamily: AR_FONT, fontSize: 38, lineHeight: 78, color: T.text, textAlign: "right", writingDirection: "rtl" }}>{ar}</Text>
        {tr && <Text style={{ fontFamily: uiFont("500"), fontSize: 25, lineHeight: 40, color: T.text }}>{clip(tr.text, 420)}</Text>}
        <View style={{ height: 1.5, backgroundColor: T.ornament, opacity: 0.6 }} />
        <View style={{ gap: 4 }}>
          <Text style={{ fontFamily: uiFont("700"), fontSize: 21, color: T.accent }}>{refLine(h)}</Text>
          <Text style={{ fontFamily: uiFont("400"), fontSize: 16, color: T.textMuted }}>ตัวบท/เลข/เกรด: {h.sources.ar.name}{tr ? ` · คำแปล: ${tr.source}` : ""}</Text>
          {long && <Text style={{ fontFamily: uiFont("400"), fontSize: 16, color: T.textMuted }}>ข้อความย่อ — อ่านฉบับเต็มใน Hlog</Text>}
        </View>
        {tr && <View style={{ backgroundColor: T.notice, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 16 }}><Text style={{ fontFamily: uiFont("700"), fontSize: 20, color: T.onNotice }}>{noticeText(h)}</Text></View>}
      </View>
      <Text style={{ fontFamily: uiFont("800"), fontSize: 24, color: T.text, textAlign: "center", marginTop: 14 }}>Hlog<Text style={{ color: T.accent }}>.</Text></Text>
    </View>
  );
});
