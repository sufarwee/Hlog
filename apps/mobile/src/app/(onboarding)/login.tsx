import React, { useEffect, useMemo, useState } from "react";
import { Platform, View } from "react-native";
import { useRouter } from "expo-router";
import { brand, loginOrder, type LoginMethod } from "@hlog/core";
import { Button, Screen, T, Wordmark } from "@/components/ui";
import { Logo } from "@/components/Logo";
import { useApp } from "@/state/app";
import { authClient } from "@/lib/auth-client";
import { fetchEnabledProviders } from "@/lib/api";
import { API_URL } from "@/lib/config";
import { useTheme } from "@/theme/ThemeProvider";

const LABEL: Record<LoginMethod, string> = { line: "ต่อด้วย LINE", google: "ต่อด้วย Google", apple: "ต่อด้วย Apple", microsoft: "ต่อด้วย Microsoft" };

export default function Login() {
  const router = useRouter();
  const { theme } = useTheme();
  const { advance, region, lastLogin, rememberLogin } = useApp();
  const [enabled, setEnabled] = useState<Partial<Record<LoginMethod, boolean>>>({});
  const [busy, setBusy] = useState<LoginMethod | "dev" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { void fetchEnabledProviders().then(setEnabled); }, []);

  const platform = Platform.OS === "ios" ? "ios" : Platform.OS === "android" ? "android" : "web";
  // แสดงครบทุกค่ายเสมอ (ลำดับตามแพลตฟอร์ม/ประเทศ) — ค่ายที่ยังไม่ได้ตั้งค่าบัญชีนักพัฒนาจะกดไม่ได้และบอกว่า "เร็วๆ นี้"
  const order = useMemo(() => loginOrder({ platform, country: region, lastUsed: lastLogin, enabled: { line: true, google: true, apple: true, microsoft: true } }), [platform, region, lastLogin]);

  const go = () => { advance("login_success"); router.replace("/setup"); };

  async function signIn(m: LoginMethod) {
    setError(null); setBusy(m);
    try {
      // LINE ลงทะเบียนเป็น social provider ชื่อ "line-th" / "line-jp" (ตรวจกับ server จริงแล้ว) — channel แยกตามประเทศ
      const provider = m === "line" ? (region === "JP" ? "line-jp" : "line-th") : m;
      const res = await authClient.signIn.social({ provider, callbackURL: "/" });
      if (res?.error) throw new Error(res.error.message);
      rememberLogin(m); go();
    } catch (e) {
      // ผู้ใช้กดยกเลิกใน sheet ของ provider = กลับมาหน้าเดิมเงียบๆ
      const msg = e instanceof Error ? e.message : "";
      if (!/cancel|dismiss/i.test(msg)) setError("เข้าสู่ระบบไม่สำเร็จ ลองอีกครั้ง");
    } finally { setBusy(null); }
  }

  // เฉพาะตอนพัฒนา: ล็อกอินบัญชีทดสอบ (API เปิด email login เฉพาะ ENV=dev) เพื่อลอง flow ทั้งหมดโดยไม่ต้องมีบัญชี Google/LINE
  async function devLogin() {
    setError(null); setBusy("dev");
    try {
      const body = { email: "dev@hlog.test", password: "dev-password-123", name: "Dev" };
      let r = await authClient.signIn.email({ email: body.email, password: body.password });
      if (r.error) r = (await authClient.signUp.email(body)) as typeof r;
      if (r.error) throw new Error(r.error.message);
      go();
    } catch { setError(`เข้าไม่สำเร็จ: เรียก API ที่ ${API_URL} ไม่ได้ (ต้องเปิด API และตั้ง EXPO_PUBLIC_API_URL ให้เป็นไอพีของ Mac)`); } finally { setBusy(null); }
  }

  return (
    <Screen>
      <View style={{ flex: 1, padding: 24, justifyContent: "space-between" }}>
        <View style={{ alignItems: "center", marginTop: 56, gap: 8 }}>
          <Logo size={92} />
          <Wordmark size={44} />
          <T muted style={{ textAlign: "center" }}>{brand.slogan}</T>
        </View>

        <View style={{ gap: 12 }}>
          {order.map((m, i) => (
            <Button key={m} title={enabled[m] ? LABEL[m] : `${LABEL[m]}  ·  เร็วๆ นี้`} variant={i === 0 && enabled[m] ? "primary" : "secondary"} busy={busy === m}
              disabled={!enabled[m] || (!!busy && busy !== m)} onPress={() => signIn(m)} />
          ))}
          {__DEV__ && <Button title="ทดลองใช้ด้วยบัญชีทดสอบ (เฉพาะช่วงพัฒนา)" variant="secondary" busy={busy === "dev"} onPress={devLogin} />}
          {error && <T size={15} style={{ color: theme.warn, textAlign: "center" }}>{error}</T>}
        </View>

        <View style={{ gap: 4 }}>
          <Button title="ข้ามไปก่อน  ›" variant="text" onPress={() => { advance("skip_login"); router.replace("/setup"); }} />
          <T size={13} muted style={{ textAlign: "center" }}>
            เมื่อต่อ แปลว่ายอมรับเงื่อนไขและความเป็นส่วนตัว
          </T>
        </View>
      </View>
    </Screen>
  );
}
