import React from "react";
import { Stack, useRouter } from "expo-router";
import { onNotificationTap } from "@/lib/notifications";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { FONT_ASSETS } from "@/theme/fonts";
import { ThemeProvider, useTheme } from "@/theme/ThemeProvider";
import { AppProvider } from "@/state/app";
import { HadithProvider } from "@/data/HadithProvider";
import { UserDataProvider } from "@/data/UserDataProvider";
import { ToastHost } from "@/components/ToastHost";

function Inner() {
  const { theme } = useTheme();
  const router = useRouter();
  React.useEffect(() => onNotificationTap(() => router.push("/read")), [router]);
  return (
    <>
      <StatusBar style={theme.mode === "dark" ? "light" : "dark"} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "transparent" } }} />
      <ToastHost />
    </>
  );
}
export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(FONT_ASSETS);
  if (!fontsLoaded && !fontError) return null;          // ฟอนต์ฝังในแอป โหลดเสร็จในเสี้ยววินาที
  return (
    <ThemeProvider>
      <AppProvider>
        <HadithProvider>
          <UserDataProvider>
            <Inner />
          </UserDataProvider>
        </HadithProvider>
      </AppProvider>
    </ThemeProvider>
  );
}
