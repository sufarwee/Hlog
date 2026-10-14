// ควิซหะดีษ — docs/design/quiz.md · ตัวสร้างโจทย์เป็นฟังก์ชันล้วน (ไม่แตะ DB) รับข้อมูลที่ repo.quizPool() ดึงมา
// ระดับ: easy = ทายหมวด (จากคำแปล) · medium = ทายคัมภีร์ (จากคำแปล) · hard = ทายเลขหะดีษ (จากอาหรับ+คำแปลถ้ามี)
// ไม่ถามเรื่องเกรด: หะดีษอ่อน/ปลอมไม่มีคำแปล และเราไม่นำข้อความอ่อนมาเป็นโจทย์ (ความปลอดภัย)
export type QuizLevel = "easy" | "medium" | "hard";
import type { Rng } from "./puzzle";

export interface TopicRow { hadithId: number; text: string; textAr: string; topicId: number; topicName: string; refLabel: string }
export interface CollectionRow { hadithId: number; text: string; textAr: string; collection: string; collectionName: string; refLabel: string }
export interface NumberRow { hadithId: number; text: string | null; textAr: string; collection: string; collectionName: string; no: number; maxNo: number; refLabel: string }
export interface QuizPool { topics: TopicRow[]; collections: CollectionRow[]; numbers: NumberRow[]; allTopics: Array<{ id: number; name: string }>; allCollections: Array<{ id: string; name: string }> }

export interface QuizQuestion {
  id: string; level: QuizLevel; hadithId: number;
  promptText: string | null;   // ข้อความภาษาผู้ใช้ (แสดงพร้อมแถบเตือนแดงที่ UI)
  promptAr: string;            // อาหรับ (บล็อกแยก)
  question: string;            // คำถาม
  options: string[]; correct: number;
  hints: string[];             // ใช้ได้ 3 ขั้น
  answerLabel: string;         // ข้อความเฉลย
  refLabel: string;
}

export function shuffle<T>(xs: readonly T[], rng: Rng): T[] {
  const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; } return a;
}
const pick = <T>(xs: readonly T[], rng: Rng) => xs[Math.floor(rng() * xs.length)]!;
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n).replace(/\s+\S*$/, "") + "…" : s);

function withOptions(correct: string, distractors: string[], rng: Rng): { options: string[]; correct: number } {
  const options = shuffle([correct, ...distractors], rng);
  return { options, correct: options.indexOf(correct) };
}

export function buildQuestions(level: QuizLevel, pool: QuizPool, count = 10, rng: Rng = Math.random): QuizQuestion[] {
  const out: QuizQuestion[] = [], usedHadith = new Set<number>();
  const take = <T extends { hadithId: number }>(rows: T[]) => shuffle(rows, rng).filter((r) => !usedHadith.has(r.hadithId));

  if (level === "easy") {
    for (const r of take(pool.topics)) {
      if (out.length >= count) break;
      const others = shuffle(pool.allTopics.filter((t) => t.id !== r.topicId && t.name !== r.topicName), rng).slice(0, 3).map((t) => t.name);
      if (others.length < 3) continue;
      usedHadith.add(r.hadithId);
      const o = withOptions(r.topicName, others, rng);
      out.push({ id: `easy:${r.hadithId}`, level, hadithId: r.hadithId, promptText: clip(r.text, 260), promptAr: clip(r.textAr, 220), question: "หะดีษนี้อยู่ในหมวดใด?", ...o,
        hints: [`ขึ้นต้นด้วย “${r.topicName.slice(0, 2)}…”`, `หมวดนี้มีความยาว ${r.topicName.length} ตัวอักษร`, `คัมภีร์อ้างอิง: ${r.refLabel}`], answerLabel: r.topicName, refLabel: r.refLabel });
    }
  } else if (level === "medium") {
    for (const r of take(pool.collections)) {
      if (out.length >= count) break;
      const others = shuffle(pool.allCollections.filter((c) => c.id !== r.collection), rng).slice(0, 3).map((c) => c.name);
      if (others.length < 3) continue;
      usedHadith.add(r.hadithId);
      const o = withOptions(r.collectionName, others, rng);
      out.push({ id: `medium:${r.hadithId}`, level, hadithId: r.hadithId, promptText: clip(r.text, 260), promptAr: clip(r.textAr, 220), question: "หะดีษนี้อยู่ในคัมภีร์เล่มใด?", ...o,
        hints: ["ตัดตัวเลือกที่ไม่ใช่ออก 1 ข้อ", "ตัดตัวเลือกที่ไม่ใช่ออก 2 ข้อ", `ผู้บันทึก: ${r.collectionName.split(" ").slice(-2).join(" ")}`], answerLabel: r.collectionName, refLabel: r.refLabel });
    }
  } else {
    for (const r of take(pool.numbers)) {
      if (out.length >= count) break;
      const near = new Set<number>([r.no]); let guard = 0;
      while (near.size < 4 && guard++ < 60) {
        const d = (1 + Math.floor(rng() * 60)) * (rng() < 0.5 ? -1 : 1), v = r.no + d;
        if (v >= 1 && v <= r.maxNo) near.add(v);
      }
      if (near.size < 4) continue;
      usedHadith.add(r.hadithId);
      const o = withOptions(String(r.no), [...near].filter((v) => v !== r.no).map(String), rng);
      const hundreds = Math.floor(r.no / 100);
      out.push({ id: `hard:${r.hadithId}`, level, hadithId: r.hadithId, promptText: r.text ? clip(r.text, 260) : null, promptAr: clip(r.textAr, 260),
        question: `หะดีษนี้คือหะดีษที่เท่าไรของ ${r.collectionName}?`, ...o,
        hints: [`อยู่ในช่วง ${Math.floor(r.no / 1000) * 1000}–${Math.floor(r.no / 1000) * 1000 + 999}`, `หลักร้อยคือ ${hundreds}`, `ตัวเลขลงท้ายด้วย ${r.no % 10}`], answerLabel: `${r.collectionName} ${r.no}`, refLabel: r.refLabel });
    }
  }
  return out;
}

/** คะแนน: ถูกครั้งแรก 10 · ใช้คำใบ้ −3 ต่อขั้น (ต่ำสุด 1 ถ้าตอบถูก) · ตอบผิด 0 */
export interface QuizAnswer { correct: boolean; hintsUsed: number }
export const questionScore = (a: QuizAnswer) => (a.correct ? Math.max(1, 10 - 3 * Math.min(3, a.hintsUsed)) : 0);
export function quizResult(answers: readonly QuizAnswer[]) {
  const score = answers.reduce((s, a) => s + questionScore(a), 0), max = answers.length * 10;
  const correct = answers.filter((a) => a.correct).length;
  return { score, max, correct, total: answers.length, stars: (correct / Math.max(1, answers.length) >= 0.9 ? 3 : correct / Math.max(1, answers.length) >= 0.6 ? 2 : 1) as 1 | 2 | 3 };
}
