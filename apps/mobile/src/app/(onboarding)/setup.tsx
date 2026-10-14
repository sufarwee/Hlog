import React, { useState } from "react";
import { ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { themeList, type SetupChoices, type ThemeId } from "@hlog/core";
import { Button, Chip, Screen, Surface, T, Wordmark, FontSizeButton } from "@/components/ui";
import { Logo } from "@/components/Logo";
import { useApp } from "@/state/app";
import { useTheme } from "@/theme/ThemeProvider";

const LANGS: Array<[SetupChoices["localLang"], string]> = [
  ["th", "ไทย"], ["vi", "Tiếng Việt"], ["ja", "日本語"], ["zh", "中文"], ["km", "ខ្មែរ"], ["my", "မြန်မာ"], ["ms", "Melayu"], ["id", "Indonesia"], ["en", "English"],
];

export default function Setup() {
  const router = useRouter();
  const { setup, saveSetup, advance } = useApp();
  const { pref, setPref } = useTheme();
  const [lang, setLang] = useState(setup.localLang);
  const [mode, setMode] = useState(setup.openMode);

  const finish = async () => {
    await saveSetup({ localLang: lang, openMode: mode, theme: pref });
    advance("setup_done"); router.replace("/read");
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 24, gap: 22 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <Logo size={52} />
          <View style={{ flex: 1 }}><Wordmark size={30} /><T size={14} muted>ตั้งค่าเริ่มต้น เปลี่ยนได้ทุกเมื่อที่แท็บ “ฉัน”</T></View>
          <FontSizeButton />
        </View>

        <Surface style={{ padding: 18, gap: 12 }}>
          <T weight="700">ภาษาของฉัน (คำแปล)</T>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {LANGS.map(([c, label]) => <Chip key={c} label={label} selected={lang === c} onPress={() => setLang(c)} />)}
          </View>
        </Surface>

        <Surface style={{ padding: 18, gap: 12 }}>
          <T weight="700">เปิดแอปมาแล้วเจออะไร</T>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Chip label="หะดีษสุ่ม" selected={mode === "random"} onPress={() => setMode("random")} />
            <Chip label="ถามอารมณ์ก่อน" selected={mode === "mood"} onPress={() => setMode("mood")} />
          </View>
        </Surface>

        <Surface style={{ padding: 18, gap: 12 }}>
          <T weight="700">ธีม</T>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <Chip label="ตามระบบ" selected={pref === "system"} onPress={() => setPref("system")} />
            {themeList.map((t) => <Chip key={t.id} label={t.name.th} selected={pref === t.id} onPress={() => setPref(t.id as ThemeId)} />)}
          </View>
        </Surface>

        <View style={{ gap: 4 }}>
          <Button title="เริ่มเลย" variant="primary" onPress={finish} />
          <Button title="ข้าม" variant="text" onPress={() => { advance("skip_setup"); router.replace("/read"); }} />
        </View>
      </ScrollView>
    </Screen>
  );
}
