// ข้อมูลเสริม: ดาวน์โหลดหะดีษครบทุกบท + อังกฤษครบทุกบท (D-022) — แสดงที่มาและขนาดก่อนโหลด
import React, { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { useSQLiteContext } from "expo-sqlite";
import { Button, Card, DecoIcon, T } from "@/components/ui";
import { useTheme } from "@/theme/ThemeProvider";
import { getInstalled, installPack, PACKS, supported } from "@/lib/packs";

export function PacksCard() {
  const db = useSQLiteContext();
  const { theme } = useTheme();
  const [installed, setInstalled] = useState<string[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ pct: number; label: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const refresh = useCallback(() => { void getInstalled().then(setInstalled); }, []);
  useEffect(refresh, [refresh]);

  const run = async (id: string) => {
    setBusyId(id); setError(null); setProgress({ pct: 0, label: "เริ่ม…" });
    try { await installPack(db, id, (pct, label) => setProgress({ pct, label })); }
    catch (e) { setError(e instanceof Error ? e.message : "เกิดข้อผิดพลาด"); }
    finally { setBusyId(null); setProgress(null); refresh(); }
  };

  return (
    <Card style={{ gap: 12 }}>
      <T weight="700">ข้อมูลเสริม</T>
      <T size={14} muted>ดาวน์โหลดเพิ่มเมื่ออยากอ่านครบทุกบท แนะนำให้ใช้ Wi-Fi</T>
      {!supported && <T size={14} muted>ดาวน์โหลดได้เฉพาะในแอปมือถือ</T>}
      {PACKS.map((p) => {
        const done = installed.includes(p.id);
        const blocked = !p.requires.every((r) => installed.includes(r));
        return (
          <View key={p.id} style={{ gap: 4 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}><T weight="600">{p.titleTh}</T>{done ? <DecoIcon name="checkmark-circle" size={18} color={theme.ok} /> : null}</View>
            <T size={13} muted>{p.descTh}</T>
            {!done && (
              <Button title={blocked ? `ต้องโหลด "${PACKS.find((x) => x.id === p.requires[0])?.titleTh}" ก่อน` : `ดาวน์โหลด (~${p.approxMB} MB)`}
                variant={blocked ? "secondary" : "primary"} disabled={blocked || !supported || busyId !== null} busy={busyId === p.id}
                onPress={() => void run(p.id)} />
            )}
            {busyId === p.id && progress && <T size={13} muted>{progress.label} {progress.pct}%</T>}
          </View>
        );
      })}
      {error && <T size={13} style={{ color: theme.warn }}>ไม่สำเร็จ: {error}</T>}
    </Card>
  );
}
