// เครื่องมือหัวหน้าอ่าน: โหมดอ่าน (ตามธีม/สว่าง/ซีเปีย/หรี่แสง/มืด) และแชร์ (ข้อความ/การ์ดภาพ) — แผ่นล่างแบบเดียวกับปุ่ม Aa
import React, { useRef, useState } from "react";
import { Modal, Platform, Pressable, View } from "react-native";
import type { HadithView } from "@hlog/core";
import { Button, IconButton, Surface, T } from "@/components/ui";
import { ShareCard } from "./ShareCard";
import { READ_MODES, themeForReadMode, useTheme, type ReadMode } from "@/theme/ThemeProvider";
import { shareAsImage, shareAsText } from "@/lib/share";

function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable accessibilityLabel="ปิด" style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.35)", justifyContent: "flex-end" }} onPress={onClose}>
        <Pressable accessible={false} onPress={() => {}}>
          <Surface blur radius={28} style={{ margin: 12, padding: 20, gap: 14, alignSelf: "center", width: "100%", maxWidth: 560 }}>
            <T size={17} weight="700" accessibilityRole="header">{title}</T>
            {children}
          </Surface>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function ReadModeButton({ mode, onChange }: { mode: ReadMode; onChange: (m: ReadMode) => void }) {
  const { theme } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton icon="contrast-outline" label="โหมดการอ่าน" onPress={() => setOpen(true)} />
      <Sheet open={open} onClose={() => setOpen(false)} title="โหมดการอ่าน">
        <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap" }}>
          {READ_MODES.map((m) => {
            const t = themeForReadMode(m.id), on = mode === m.id;
            const bg = t?.bg ?? theme.bg, fg = t?.text ?? theme.text;
            return (
              <Pressable key={m.id} onPress={() => onChange(m.id)} accessibilityRole="radio" accessibilityLabel={m.th} accessibilityState={{ selected: on }}
                style={{ width: "30%", flexGrow: 1, minHeight: 76, borderRadius: 18, backgroundColor: bg, borderWidth: on ? 3 : 1, borderColor: on ? theme.accent : theme.line, alignItems: "center", justifyContent: "center", gap: 4 }}>
                <T size={22} weight="700" style={{ color: fg }}>ก</T>
                <T size={13} weight={on ? "700" : "500"} style={{ color: fg }}>{m.th}</T>
              </Pressable>
            );
          })}
        </View>
        <T size={13} muted>เปลี่ยนเฉพาะหน้าอ่าน ไม่เปลี่ยนธีมของทั้งแอป</T>
        <Button title="เสร็จ" variant="primary" onPress={() => setOpen(false)} />
      </Sheet>
    </>
  );
}

export function ShareButton({ h }: { h: HadithView }) {
  const { theme } = useTheme();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const card = useRef<View>(null);
  const web = Platform.OS === "web";
  async function image() {
    setBusy(true); setErr(null);
    try { const ok = await shareAsImage(card.current); if (!ok) setErr("เครื่องนี้แชร์ไฟล์ภาพไม่ได้ ลองแชร์เป็นข้อความ"); else setOpen(false); }
    catch { setErr("สร้างการ์ดภาพไม่สำเร็จ ลองแชร์เป็นข้อความ"); }
    finally { setBusy(false); }
  }
  return (
    <>
      <IconButton icon="share-outline" label="แชร์หะดีษ" onPress={() => { setErr(null); setOpen(true); }} />
      <Sheet open={open} onClose={() => setOpen(false)} title="แชร์หะดีษ">
        <T size={14} muted>ทุกแบบมีเลข เกรด ที่มา และข้อความเตือน "ควรศึกษาจากภาษาอาหรับเป็นหลัก" ติดไปด้วยเสมอ</T>
        <Button title="ส่งเป็นข้อความ" icon="chatbubble-ellipses-outline" onPress={() => { void shareAsText(h); setOpen(false); }} />
        {!web && <Button title="ส่งเป็นการ์ดภาพ" icon="image-outline" variant="primary" busy={busy} onPress={() => void image()} />}
        {err ? <T size={13} style={{ color: theme.warn }}>{err}</T> : null}
        <Button title="ยกเลิก" variant="text" onPress={() => setOpen(false)} />
      </Sheet>
      {/* การ์ดสำหรับจับภาพ: วาดไว้นอกจอ */}
      {!web && <View pointerEvents="none" style={{ position: "absolute", left: -5000, top: 0 }}><ShareCard ref={card} h={h} /></View>}
    </>
  );
}
