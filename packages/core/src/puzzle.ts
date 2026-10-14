// เกมต่อภาพ: สลับช่อง n×n (ลากสลับ 2 ช่อง) — docs/design/puzzle.md
export type Rng = () => number;

/** permutation ของ 0..n²-1 ที่ไม่ใช่ identity และมีช่องถูกที่ไม่เกิน ⌊cells/3⌋ (ท้าทายพอแต่ไม่ยากเกินเด็ก) */
export function shuffleTiles(grid: number, rng: Rng = Math.random): number[] {
  const n = grid * grid, maxFixed = Math.floor(n / 3);
  for (let attempt = 0; attempt < 200; attempt++) {
    const a = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; }
    if (a.filter((v, i) => v === i).length <= maxFixed && !isSolved(a)) return a;
  }
  // สำรอง: หมุนวน (derangement แน่นอน)
  return Array.from({ length: n }, (_, i) => (i + 1) % n);
}
/** state[pos] = หมายเลขชิ้นภาพที่อยู่ช่อง pos */
export const isSolved = (state: readonly number[]) => state.every((v, i) => v === i);
export const swapTiles = (state: readonly number[], a: number, b: number) => { const s = [...state]; [s[a], s[b]] = [s[b]!, s[a]!]; return s; };
export const correctCount = (state: readonly number[]) => state.filter((v, i) => v === i).length;
/** ดาว 1-3 จากจำนวนครั้งที่สลับเทียบกับขั้นต่ำที่เป็นไปได้ */
export function stars(moves: number, state0: readonly number[]): 1 | 2 | 3 {
  const min = minSwaps(state0);
  return moves <= min + 2 ? 3 : moves <= Math.ceil(min * 1.8) + 2 ? 2 : 1;
}
/** จำนวนการสลับขั้นต่ำเพื่อเรียงให้ถูก = n − จำนวนวงจร */
export function minSwaps(state: readonly number[]): number {
  const seen = new Array(state.length).fill(false); let cycles = 0;
  for (let i = 0; i < state.length; i++) if (!seen[i]) { cycles++; for (let j = i; !seen[j]; j = state[j]!) seen[j] = true; }
  return state.length - cycles;
}
