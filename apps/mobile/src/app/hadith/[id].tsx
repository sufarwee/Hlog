import React, { useEffect, useState } from "react";
import { ScrollView } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useLocalSearchParams } from "expo-router";
import type { HadithView } from "@hlog/core";
import { HeaderBar, Screen, T } from "@/components/ui";
import { HadithReader } from "@/components/hadith/HadithReader";
import { ReadModeButton, ShareButton } from "@/components/hadith/ReaderTools";
import { useRepo } from "@/data/HadithProvider";
import { useApp } from "@/state/app";
import { ThemeOverride, themeForReadMode, useReadMode, useTheme } from "@/theme/ThemeProvider";

function Content({ h, mode, setMode, langAvailable, wantLang }: { h: HadithView | null | undefined; mode: Parameters<typeof themeForReadMode>[0]; setMode: (m: typeof mode) => void; langAvailable: boolean; wantLang: string }) {
  const { theme } = useTheme();
  return (
    <>
      <StatusBar style={theme.mode === "dark" ? "light" : "dark"} />
      <Screen>
        <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48, gap: 12 }}>
          <HeaderBar right={<>{h ? <ShareButton h={h} /> : null}<ReadModeButton mode={mode} onChange={setMode} /></>} />
          {h === undefined ? <T muted>กำลังโหลด…</T> : h === null ? <T>ไม่พบหะดีษนี้</T> : <HadithReader h={h} langAvailable={langAvailable} wantLang={wantLang} />}
        </ScrollView>
      </Screen>
    </>
  );
}

export default function HadithScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { repo, langAvailable } = useRepo();
  const { setup } = useApp();
  const [mode, setMode] = useReadMode();
  const [h, setH] = useState<HadithView | null | undefined>(undefined);
  useEffect(() => { void repo.getHadith(Number(id)).then(setH); }, [id, repo]);
  return (
    <ThemeOverride theme={themeForReadMode(mode)}>
      <Content h={h} mode={mode} setMode={setMode} langAvailable={langAvailable} wantLang={setup.localLang} />
    </ThemeOverride>
  );
}
