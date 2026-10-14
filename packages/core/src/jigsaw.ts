// เรขาคณิตจิ๊กซอว์ชิ้นจริง (ปุ่มนูน/เว้า) — พิกัดทั้งหมดเป็น "หน่วยกระดาน" (กระดาน = สี่เหลี่ยมจัตุรัส 0..1)
// ขอบร่วมของชิ้นข้างเคียงเป็นเส้นโค้งเดียวกัน (ชิ้นหนึ่งนูน อีกชิ้นเว้า) → ประกบกันพอดี · ผลคงที่ตาม seed
export interface JigsawPiece { id: number; row: number; col: number; path: string; box: { x: number; y: number; w: number; h: number }; home: { x: number; y: number }; tabs: [number, number, number, number] }

/** เม็ดสุ่มคงที่ (mulberry32) */
function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const f = (n: number) => Math.round(n * 10000) / 10000;

/** ขอบ A→B (ตามเข็มนาฬิการอบชิ้น) · sign: +1 = ปุ่มนูนออกนอกชิ้น, -1 = เว้าเข้า, 0 = ขอบตรง */
function edge(ax: number, ay: number, bx: number, by: number, sign: number, outX: number, outY: number): string {
  if (!sign) return ` L ${f(bx)} ${f(by)}`;
  const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy);
  const p = (u: number, w: number) => `${f(ax + dx * u + outX * w * L * sign)} ${f(ay + dy * u + outY * w * L * sign)}`;
  // เส้นตรง → คอปุ่ม → หัวปุ่ม (ครึ่งวงกลมใหญ่) → คอ → เส้นตรง (สมมาตรรอบกึ่งกลางขอบ)
  const r = f(0.115 * L);
  return ` L ${p(0.38, 0)} C ${p(0.42, 0)} ${p(0.42, 0.04)} ${p(0.40, 0.06)} A ${r} ${r} 0 1 1 ${p(0.60, 0.06)} C ${p(0.58, 0.04)} ${p(0.58, 0)} ${p(0.62, 0)} L ${f(bx)} ${f(by)}`;
}

export function buildJigsaw(grid: number, seed = 1): JigsawPiece[] {
  const rnd = rng(seed), c = 1 / grid;
  // h[i][j] = ขอบล่างของชิ้น (i,j): +1 ปุ่มนูนลง · v[i][j] = ขอบขวาของชิ้น (i,j): +1 ปุ่มนูนไปขวา
  const h: number[][] = Array.from({ length: grid }, (_, i) => Array.from({ length: grid }, () => (rnd() < 0.5 ? 1 : -1))).map((r, i) => (i === grid - 1 ? r.map(() => 0) : r));
  const v: number[][] = Array.from({ length: grid }, () => Array.from({ length: grid }, (_, j) => (j === grid - 1 ? 0 : rnd() < 0.5 ? 1 : -1)));
  const out: JigsawPiece[] = [];
  for (let i = 0; i < grid; i++) for (let j = 0; j < grid; j++) {
    const x0 = j * c, y0 = i * c, x1 = x0 + c, y1 = y0 + c;
    const top = i === 0 ? 0 : -h[i - 1]![j]!, right = v[i]![j]!, bottom = h[i]![j]!, left = j === 0 ? 0 : -v[i]![j - 1]!;
    // ตามเข็ม: บน (ซ้าย→ขวา, ออกนอก = ขึ้น) · ขวา (บน→ล่าง, ออก = ขวา) · ล่าง (ขวา→ซ้าย, ออก = ลง) · ซ้าย (ล่าง→บน, ออก = ซ้าย)
    const d = `M ${f(x0)} ${f(y0)}` + edge(x0, y0, x1, y0, top, 0, -1) + edge(x1, y0, x1, y1, right, 1, 0) + edge(x1, y1, x0, y1, bottom, 0, 1) + edge(x0, y1, x0, y0, left, -1, 0) + " Z";
    const pad = 0.24 * c;
    out.push({ id: i * grid + j, row: i, col: j, path: d, box: { x: f(x0 - pad), y: f(y0 - pad), w: f(c + 2 * pad), h: f(c + 2 * pad) }, home: { x: f(x0), y: f(y0) }, tabs: [top, right, bottom, left] });
  }
  return out;
}

/** วางชิ้นลงถาด: คืนตำแหน่งเริ่มต้น (หน่วยกระดาน) กระจายแบบคงที่ตาม seed */
export function scatter(count: number, seed = 7): Array<{ x: number; y: number }> {
  const rnd = rng(seed); return Array.from({ length: count }, () => ({ x: rnd(), y: rnd() }));
}

/** ชิ้นถูกวางใกล้ตำแหน่งจริงพอจะ "ล็อก" ไหม (ระยะเป็นหน่วยกระดาน) */
export const snaps = (x: number, y: number, home: { x: number; y: number }, grid: number) => Math.hypot(x - home.x, y - home.y) <= 0.32 / grid;

/** ดาวของจิ๊กซอว์ตามเวลาที่ใช้ต่อชิ้น: ≤8 วิ/ชิ้น = 3 ดาว · ≤18 วิ/ชิ้น = 2 ดาว */
export function jigsawStars(seconds: number, pieces: number): 1 | 2 | 3 { const per = seconds / Math.max(1, pieces); return per <= 8 ? 3 : per <= 18 ? 2 : 1; }
