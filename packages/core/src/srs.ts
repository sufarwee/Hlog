// ทบทวนเว้นระยะ (SM-2 แบบย่อ) — docs/design/flashcard.md · ใช้กับ vault (id deterministic ตาม core/sync.ts)
export type SrsAnswer = "hard" | "good" | "easy";
export interface SrsState { interval: number; ease: number; reps: number; due: number }   // due/interval หน่วย "วัน" (epoch days)

export const epochDay = (d: Date | number = Date.now()) => Math.floor((typeof d === "number" ? d : d.getTime()) / 86_400_000);
export const newCard = (today: number): SrsState => ({ interval: 0, ease: 2.5, reps: 0, due: today });

export function review(s: SrsState, answer: SrsAnswer, today: number): SrsState {
  if (answer === "hard") return { interval: 1, ease: Math.max(1.3, +(s.ease - 0.2).toFixed(2)), reps: 0, due: today + 1 };
  const reps = s.reps + 1;
  const base = reps === 1 ? 1 : reps === 2 ? 3 : Math.round(Math.max(1, s.interval) * s.ease);
  const interval = answer === "easy" ? Math.max(base, Math.round(base * 1.3)) + (reps <= 2 ? 1 : 0) : base;
  return { interval, ease: answer === "easy" ? +(s.ease + 0.15).toFixed(2) : s.ease, reps, due: today + interval };
}

/** การ์ดที่ถึงกำหนด: เรียงที่ค้างนานสุดก่อน จำกัดต่อรอบ (ไม่ให้ท่วมผู้ใช้) */
export function dueCards<T extends { due: number }>(cards: readonly T[], today: number, limit = 20): T[] {
  return cards.filter((c) => c.due <= today).sort((a, b) => a.due - b.due).slice(0, limit);
}
