// ทะเบียนเกม — แท็บ "เล่น" แสดงเป็น 3 หมวด (เพิ่มเกมใหม่ = เพิ่มแถวที่นี่ ไม่ต้องแก้ navigation)
export type GameCategory = "general" | "kids" | "casual";

export interface GameDef {
  id: string;
  category: GameCategory;
  name: { th: string; en: string };
  phase: 1 | 2 | 3;
  needsReading: boolean;   // false = เด็กเล็กที่ยังอ่านไม่ออกเล่นได้
  design: string;          // docs/design/<file>
}

export const gameCategories: Record<GameCategory, { th: string; en: string; hint: { th: string } }> = {
  general: { th: "ฝึกทดสอบ", en: "Practice", hint: { th: "ทดสอบและทบทวนความรู้หะดีษ" } },
  kids:    { th: "สำหรับเด็ก", en: "Kids", hint: { th: "ไม่ต้องอ่านออก พ่อแม่ทำด้วยกันได้" } },
  casual:  { th: "ทดสอบสั้น", en: "Quick", hint: { th: "จบใน 1-2 นาที" } },
};

export const games: GameDef[] = [
  { id: "quiz",       category: "general", name: { th: "แบบทดสอบหะดีษ", en: "Hadith Quiz" },  phase: 1, needsReading: true,  design: "quiz.md" },
  { id: "flashcard",  category: "general", name: { th: "ฝึกภาษาด้วยหะดีษ", en: "Language practice" },   phase: 1, needsReading: true,  design: "flashcard.md" },
  { id: "puzzle",     category: "kids",    name: { th: "ต่อภาพ", en: "Picture Puzzle" }, phase: 1, needsReading: false, design: "puzzle.md" },
  { id: "spotdiff",   category: "casual",  name: { th: "จับผิดภาพ",       en: "Spot the Difference" }, phase: 1, needsReading: false, design: "spotdiff.md" },
  { id: "crossword",  category: "casual",  name: { th: "ปริศนาอักษรไขว้", en: "Word Cross" },   phase: 2, needsReading: true,  design: "crossword.md" },
];

export const gamesByCategory = (phase: number) =>
  (Object.keys(gameCategories) as GameCategory[]).map((c) => ({
    category: c, ...gameCategories[c], items: games.filter((g) => g.category === c && g.phase <= phase),
  })).filter((g) => g.items.length > 0);
