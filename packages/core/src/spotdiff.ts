// จับผิดภาพ: ภาพ B = ภาพ A + "จุดต่าง" ที่วาดทับเป็นวงกลม (พิกัด/รัศมี 0..1 ของภาพ) — ชนิดการแก้: กลับซ้าย-ขวา / เลื่อน / ขยาย / ย้อมสี
export type DiffType = "mirror" | "shift" | "zoom" | "tint";
export interface Diff { id: number; x: number; y: number; r: number; type: DiffType }

export function mulberry(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** เลือก n จุดต่างจากตัวเลือกของภาพ (คงที่ตาม seed) แล้วกำหนดชนิดการแก้แบบหมุนเวียน */
export function pickDiffs(candidates: ReadonlyArray<{ x: number; y: number; r?: number }>, n: number, seed: number): Diff[] {
  const rnd = mulberry(seed), pool = candidates.map((c, i) => ({ c, k: rnd() + i * 1e-9 })).sort((a, b) => a.k - b.k).slice(0, Math.min(n, candidates.length));
  const types: DiffType[] = ["mirror", "tint", "shift", "zoom"];
  const off = Math.floor(rnd() * types.length);
  return pool.map((p, i) => ({ id: i, x: p.c.x, y: p.c.y, r: p.c.r ?? 0.085, type: types[(i + off) % types.length]! }));
}

/** แตะที่ (x,y) (0..1) ตรงจุดต่างที่ยังไม่เจอไหม — คืน id หรือ null (ยอมคลาดเล็กน้อยให้นิ้วแตะง่าย) */
export function hitDiff(diffs: readonly Diff[], found: ReadonlySet<number>, x: number, y: number, slack = 0.03): number | null {
  let best: { id: number; d: number } | null = null;
  for (const d of diffs) { if (found.has(d.id)) continue; const dist = Math.hypot(x - d.x, y - d.y); if (dist <= d.r + slack && (!best || dist < best.d)) best = { id: d.id, d: dist }; }
  return best?.id ?? null;
}

/** ดาว 1-3: แตะผิดน้อยและไม่ใช้คำใบ้ = 3 ดาว */
export function spotStars(wrongTaps: number, hints: number): 1 | 2 | 3 { const bad = wrongTaps + hints * 2; return bad <= 2 ? 3 : bad <= 6 ? 2 : 1; }
