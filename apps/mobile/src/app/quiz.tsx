// ควิซหะดีษ 3 ระดับ (docs/design/quiz.md) — โจทย์สร้างอัตโนมัติจากข้อมูลจริง ทำงานในเครื่อง
import React, { useEffect, useMemo, useState } from "react";
import { ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { buildQuestions, questionScore, quizResult, type QuizAnswer, type QuizLevel, type QuizQuestion } from "@hlog/core";
import { Ionicons } from "@expo/vector-icons";
import { Button, HeaderBar, Option, Screen, Surface, T } from "@/components/ui";
import { Snippet } from "@/components/hadith/Snippet";
import { useRepo } from "@/data/HadithProvider";
import { useUserData } from "@/data/UserDataProvider";
import { givePoints } from "@/lib/points";
import { useTheme } from "@/theme/ThemeProvider";

const LEVELS: Array<{ id: QuizLevel; th: string; hint: string }> = [
  { id: "easy", th: "ง่าย", hint: "ทายหมวดของหะดีษ" },
  { id: "medium", th: "กลาง", hint: "ทายว่าอยู่ในคัมภีร์เล่มใด" },
  { id: "hard", th: "ยาก", hint: "ทายเลขหะดีษ" },
];
const BADGE = ["ก", "ข", "ค", "ง", "จ"];

export default function Quiz() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { repo } = useRepo();
  const ud = useUserData();
  const [stage, setStage] = useState<"level" | "play" | "result">("level");
  const [level, setLevel] = useState<QuizLevel>("easy");
  const [qs, setQs] = useState<QuizQuestion[]>([]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [hints, setHints] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  const [best, setBest] = useState<Record<string, number>>({});
  const [empty, setEmpty] = useState(false);

  useEffect(() => { void ud.getProgress("quiz").then((p) => setBest(Object.fromEntries(p.map((x) => [x.levelId, x.best])))); }, [ud, stage]);

  async function start(l: QuizLevel) {
    const pool = await repo.quizPool();
    const list = buildQuestions(l, pool, 10);
    if (list.length < 3) { setEmpty(true); return; }
    setEmpty(false); setLevel(l); setQs(list); setI(0); setPicked(null); setHints(0); setAnswers([]); setStage("play");
  }
  const q = qs[i];
  const result = useMemo(() => quizResult(answers), [answers]);

  function answer(k: number) {
    if (picked !== null || !q) return;
    setPicked(k);
    setAnswers((a) => [...a, { correct: k === q.correct, hintsUsed: hints }]);
  }
  async function next() {
    if (i + 1 < qs.length) { setI(i + 1); setPicked(null); setHints(0); return; }
    const r = quizResult(answers);
    await ud.recordResult("quiz", level, r.score, r.stars);
    void givePoints(ud, "quiz", level, r.stars);
    setStage("result");
  }

  const done = picked !== null;
  const right = q && picked === q.correct;
  return (
    <Screen>
      <View style={{ flex: 1 }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: stage === "play" && done ? 230 + insets.bottom : 40, gap: 14 }}>
        <HeaderBar title={stage === "play" ? `ข้อ ${i + 1} / ${qs.length}` : "แบบทดสอบหะดีษ"} />

        {stage === "level" && (
          <View style={{ gap: 14 }}>
            <T muted>10 ข้อ ใช้เวลาราว 2-3 นาที · เลือกระดับ</T>
            {LEVELS.map((l, k) => (
              <Surface key={l.id} style={{ padding: 16, gap: 12 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                  <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: theme.accent + "1F", alignItems: "center", justifyContent: "center" }}>
                    <T weight="800" style={{ color: theme.accent }}>{k + 1}</T>
                  </View>
                  <View style={{ flex: 1 }}>
                    <T weight="700" size={18}>{l.th}</T>
                    <T muted size={14}>{l.hint}</T>
                  </View>
                  <T muted size={13}>{best[l.id] != null ? `สูงสุด ${best[l.id]}` : "ยังไม่เคยทำ"}</T>
                </View>
                <Button title="เริ่มทดสอบ" variant={l.id === "easy" ? "primary" : "secondary"} onPress={() => void start(l.id)} />
              </Surface>
            ))}
            {empty && <T style={{ color: theme.warn }}>ข้อมูลยังไม่พอสร้างโจทย์ระดับนี้</T>}
          </View>
        )}

        {stage === "play" && q && (
          <View style={{ gap: 12 }}>
            <View style={{ height: 4, borderRadius: 2, backgroundColor: theme.line }}>
              <View style={{ width: `${((i + (done ? 1 : 0)) / qs.length) * 100}%`, height: 4, borderRadius: 2, backgroundColor: theme.accent }} />
            </View>
            <Snippet ar={q.promptAr} text={q.promptText} compact arSize={20} />
            <T size={18} weight="700">{q.question}</T>
            <View style={{ gap: 8 }}>
              {q.options.map((o, k) => {
                const state = !done ? "idle" : k === q.correct ? "right" : k === picked ? "wrong" : "dim";
                return <Option key={k} badge={BADGE[k]} title={o} state={state} disabled={done} onPress={() => answer(k)} />;
              })}
            </View>
            {!done && (
              <View style={{ gap: 4 }}>
                {q.hints.slice(0, hints).map((h, k) => <T key={k} size={14} muted>ใบ้ {k + 1}: {h}</T>)}
                {hints < 3 && <Button title="ขอคำใบ้ (−3 คะแนน)" icon="bulb-outline" variant="text" onPress={() => setHints(hints + 1)} />}
              </View>
            )}
          </View>
        )}

        {stage === "result" && (
          <View style={{ gap: 14 }}>
            <Surface style={{ padding: 24, gap: 10, alignItems: "center" }}>
              <View style={{ flexDirection: "row", gap: 6 }}>
                {[0, 1, 2].map((k) => <Ionicons key={k} name={k < result.stars ? "star" : "star-outline"} size={40} color={theme.ornament ?? theme.accent} />)}
              </View>
              <T size={24} weight="800">{result.correct}/{result.total} ข้อ</T>
              <T muted>{result.score}/{result.max} คะแนน</T>
            </Surface>
            <Button title="ทดสอบอีกครั้ง" icon="refresh" variant="primary" onPress={() => void start(level)} />
            <Button title="เลือกระดับอื่น" variant="secondary" onPress={() => setStage("level")} />
          </View>
        )}
      </ScrollView>

      {/* เฉลย: แถบล่างลอย ไม่บังคำถาม/ตัวเลือก */}
      {stage === "play" && q && done && (
        <View style={{ position: "absolute", left: 12, right: 12, bottom: 8 + insets.bottom }}>
          <Surface blur style={{ padding: 16, gap: 8, borderWidth: 1.5, borderColor: right ? theme.ok : theme.warn }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Ionicons name={right ? "checkmark-circle" : "close-circle"} size={22} color={right ? theme.ok : theme.warn} />
              <T weight="800" style={{ color: right ? theme.ok : theme.warn }}>{right ? `ถูกต้อง +${questionScore({ correct: true, hintsUsed: hints })}` : "ยังไม่ถูก"}</T>
              <T size={13} muted style={{ flex: 1, textAlign: "right" }} numberOfLines={1}>{q.refLabel}</T>
            </View>
            {!right && <T size={15} numberOfLines={2}>เฉลย: {q.answerLabel}</T>}
            <View style={{ flexDirection: "row", gap: 8 }}>
              <View style={{ flex: 1 }}><Button title="อ่านบทเต็ม" variant="secondary" onPress={() => router.push(`/hadith/${q.hadithId}`)} /></View>
              <View style={{ flex: 1 }}><Button title={i + 1 < qs.length ? "ข้อต่อไป" : "ดูผล"} variant="primary" onPress={() => void next()} /></View>
            </View>
          </Surface>
        </View>
      )}
      </View>
    </Screen>
  );
}
