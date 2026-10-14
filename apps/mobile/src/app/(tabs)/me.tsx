import React, { useState } from "react";
import { Alert, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { brand, themeList } from "@hlog/core";
import { Pressable } from "react-native";
import { Button, Card, PageTitle, Screen, Surface, T, TAB_SPACE } from "@/components/ui";
import { PacksCard } from "@/components/PacksCard";
import { useApp } from "@/state/app";
import { useTheme } from "@/theme/ThemeProvider";

export default function Me() {
  const router = useRouter();
  const { user, signOut, deleteAccount } = useApp();
  const { pref, setPref, theme } = useTheme();
  const [busy, setBusy] = useState(false);

  const confirmDelete = () =>
    Alert.alert("ลบบัญชี", "ข้อมูลทั้งหมดของคุณบนเซิร์ฟเวอร์จะถูกลบถาวร (ข้อมูลในเครื่องยังอยู่) ยืนยันไหม?", [
      { text: "ยกเลิก", style: "cancel" },
      { text: "ลบบัญชี", style: "destructive", onPress: async () => {
        setBusy(true); const ok = await deleteAccount(); setBusy(false);
        if (!ok) Alert.alert("ลบไม่สำเร็จ", "ตรวจการเชื่อมต่ออินเทอร์เน็ตแล้วลองอีกครั้ง");
      } },
    ]);

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: TAB_SPACE, gap: 18 }}>
        <PageTitle title="ฉัน" subtitle="บัญชี การแจ้งเตือน ธีม และข้อมูล" />

        <Card style={{ gap: 10 }}>
          {user ? (
            <>
              <T weight="700">{user.name}</T>
              {user.email && !user.email.endsWith(".invalid") ? <T size={14} muted>{user.email}</T> : null}
              <T size={14} muted>ข้อมูลของคุณถูกเก็บข้ามเครื่องแล้ว</T>
              <Button title="ออกจากระบบ" onPress={() => void signOut()} />
            </>
          ) : (
            <>
              <T weight="700">เก็บข้อมูลไว้ข้ามเครื่อง</T>
              <T size={14} muted>เข้าสู่ระบบเพื่อไม่ให้ bookmark และคลังคำศัพท์หาย เมื่อเปลี่ยนเครื่อง</T>
              <Button title="เข้าสู่ระบบ" variant="primary" onPress={() => router.push("/login")} />
            </>
          )}
        </Card>

        <Card style={{ gap: 6 }}>
          <T weight="700">แจ้งเตือนรายวัน</T>
          <T size={14} muted>ตั้งเวลาเอง 1-5 ครั้ง หรือให้แนะนำตามเวลาละหมาด</T>
          <Button title="ตั้งค่าแจ้งเตือน" icon="notifications-outline" onPress={() => router.push("/notifications")} />
        </Card>

        <PacksCard />

        <View style={{ gap: 10 }}>
          <T size={19} weight="700">ธีม</T>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {[{ id: "system", th: "ตามระบบ", sw: [theme.bg, theme.accent] as string[] }, ...themeList.map((t) => ({ id: t.id, th: t.name.th, sw: [t.bgGradient?.[0] ?? t.bg, t.accent] }))].map((t) => {
              const on = pref === t.id;
              return (
                <Pressable key={t.id} onPress={() => setPref(t.id as never)} accessibilityRole="radio" accessibilityState={{ selected: on }} style={{ width: "30%", flexGrow: 1 }}>
                  <Surface radius={18} style={{ padding: 12, gap: 8, borderWidth: on ? 2 : 1, borderColor: on ? theme.accent : theme.line }}>
                    <View style={{ flexDirection: "row", gap: 4 }}>{t.sw.map((c, k) => <View key={k} style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: c, borderWidth: 1, borderColor: theme.line }} />)}</View>
                    <T size={14} weight={on ? "700" : "500"}>{t.th}</T>
                  </Surface>
                </Pressable>
              );
            })}
          </View>
        </View>

        {user && <Button title="ลบบัญชี" variant="text" busy={busy} onPress={confirmDelete} />}
        <T size={13} muted style={{ textAlign: "center" }}>{brand.name} — {brand.slogan}</T>
      </ScrollView>
    </Screen>
  );
}
