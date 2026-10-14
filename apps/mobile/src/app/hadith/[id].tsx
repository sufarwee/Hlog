import React, { useEffect, useState } from "react";
import { ScrollView } from "react-native";
import { useLocalSearchParams } from "expo-router";
import type { HadithView } from "@hlog/core";
import { HeaderBar, Screen, T } from "@/components/ui";
import { HadithReader } from "@/components/hadith/HadithReader";
import { useRepo } from "@/data/HadithProvider";
import { useApp } from "@/state/app";

export default function HadithScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { repo, langAvailable } = useRepo();
  const { setup } = useApp();
  const [h, setH] = useState<HadithView | null | undefined>(undefined);
  useEffect(() => { void repo.getHadith(Number(id)).then(setH); }, [id, repo]);
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48, gap: 12 }}>
        <HeaderBar />
        {h === undefined ? <T muted>กำลังโหลด…</T> : h === null ? <T>ไม่พบหะดีษนี้</T> : <HadithReader h={h} langAvailable={langAvailable} wantLang={setup.localLang} />}
      </ScrollView>
    </Screen>
  );
}
