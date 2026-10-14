// เลือก "ตำแหน่งที่เหมาะจะแก้เป็นจุดต่าง" อัตโนมัติ: วิเคราะห์ภาพ (ตาราง 10×10) หาบริเวณที่มีรายละเอียด/ขอบมาก (แก้แล้วเห็นความต่างชัด) และอยู่ห่างกัน
// ผล → data/seed/spotdiff.json {key: [{x,y,r}]} (พิกัด 0..1) · ต้องมี sips · รันซ้ำได้ · รัน: bun scripts/gen-spotdiff.ts
import { readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { $ } from "bun";
import { PNG } from "pngjs";
import { readFileSync } from "node:fs";

const ROOT = new URL("../", import.meta.url).pathname, A = ROOT + "apps/mobile/assets/history/", TMP = ROOT + "RAGDATA/images/history/spot/";
mkdirSync(TMP, { recursive: true });
const G = 10, out: Record<string, Array<{ x: number; y: number; r: number }>> = {};
for (const f of readdirSync(A).filter((x) => x.endsWith(".webp"))) {
  const key = f.replace(".webp", ""), png = `${TMP}${key}.png`;
  await $`sips -s format png -z 256 256 ${A + f} --out ${png}`.quiet();
  const im = PNG.sync.read(readFileSync(png)), W = im.width, H = im.height;
  const lum = (x: number, y: number) => { const i = (y * W + x) * 4; return 0.299 * im.data[i]! + 0.587 * im.data[i + 1]! + 0.114 * im.data[i + 2]!; };
  const cell: Array<{ cx: number; cy: number; score: number }> = [];
  for (let gy = 1; gy < G - 1; gy++) for (let gx = 1; gx < G - 1; gx++) {          // เว้นขอบภาพ
    let sum = 0, sum2 = 0, edge = 0, n = 0;
    for (let y = Math.floor((gy * H) / G); y < Math.floor(((gy + 1) * H) / G) - 1; y++) for (let x = Math.floor((gx * W) / G); x < Math.floor(((gx + 1) * W) / G) - 1; x++) {
      const l = lum(x, y); sum += l; sum2 += l * l; n++; edge += Math.abs(l - lum(x + 1, y)) + Math.abs(l - lum(x, y + 1));
    }
    const mean = sum / n, varr = sum2 / n - mean * mean;
    cell.push({ cx: (gx + 0.5) / G, cy: (gy + 0.5) / G, score: Math.sqrt(Math.max(0, varr)) + edge / n });
  }
  cell.sort((a, b) => b.score - a.score);
  const picked: typeof cell = [];
  for (const c of cell) { if (picked.every((p) => Math.hypot(p.cx - c.cx, p.cy - c.cy) >= 0.21)) picked.push(c); if (picked.length >= 8) break; }
  out[key] = picked.map((p) => ({ x: Math.round(p.cx * 1000) / 1000, y: Math.round(p.cy * 1000) / 1000, r: 0.08 }));
  console.log(key, out[key]!.length, "จุด");
}
writeFileSync(ROOT + "data/seed/spotdiff.json", JSON.stringify(out, null, 1));
