import { Redirect } from "expo-router";
import { useApp } from "@/state/app";

// ทางเข้าเดียว: ตัดสินว่าไป onboarding หรือแอปหลัก
export default function Index() {
  const { ready, onboarding } = useApp();
  if (!ready) return null;
  if (onboarding.step === "login") return <Redirect href="/login" />;
  if (onboarding.step === "setup") return <Redirect href="/setup" />;
  return <Redirect href="/read" />;
}
