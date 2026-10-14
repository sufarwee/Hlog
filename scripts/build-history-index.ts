// สร้างดัชนีสำหรับแอปจากชุดภาพที่ดึงมาแล้ว: apps/mobile/assets/history/history.json + apps/mobile/src/lib/history-images.ts (require แบบคงที่ให้ Metro)
// ใช้เฉพาะรายการที่มีไฟล์ภาพจริง · รันซ้ำได้ · รัน: bun scripts/build-history-index.ts
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const ROOT = new URL("../", import.meta.url).pathname;
const src = JSON.parse(readFileSync(ROOT + "data/seed/history.json", "utf8")).items as any[];
const spot: Record<string, Array<{ x: number; y: number; r?: number }>> = existsSync(ROOT + "data/seed/spotdiff.json") ? JSON.parse(readFileSync(ROOT + "data/seed/spotdiff.json", "utf8")) : {};
const items = src.filter((x) => existsSync(`${ROOT}apps/mobile/assets/history/${x.key}.webp`)).map((x) => ({ ...x, spot: spot[x.key] ?? [] }));
writeFileSync(ROOT + "apps/mobile/assets/history/history.json", JSON.stringify({ items }));
writeFileSync(ROOT + "apps/mobile/src/lib/history-images.ts", `// สร้างอัตโนมัติโดย scripts/build-history-index.ts — อย่าแก้มือ\nexport const HISTORY_IMAGES: Record<string, number> = {\n${items.map((x) => `  ${JSON.stringify(x.key)}: require("../../assets/history/${x.key}.webp"),`).join("\n")}\n};\n`);
console.log("ดัชนีภาพประวัติศาสตร์:", items.length, "รายการ");
