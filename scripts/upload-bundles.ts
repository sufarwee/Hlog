// อัปโหลด pack ขึ้น R2 (ต้อง wrangler login + สร้าง bucket ก่อน: bunx wrangler r2 bucket create hlog-bundles)
// รัน: bun scripts/upload-bundles.ts  — ไฟล์ pack อัปก่อน latest.json เสมอ (กันแอปเห็นรายการที่ยังไม่มีไฟล์)
import { readdirSync } from "node:fs";
const DIR = new URL("../data/bundles/", import.meta.url).pathname;
const files = readdirSync(DIR).filter((f) => f.endsWith(".sqlite.gz")).concat("latest.json");
for (const f of files) {
  const ct = f.endsWith(".json") ? "application/json" : "application/gzip";
  const r = await Bun.$`cd ${new URL("../apps/api/", import.meta.url).pathname} && bunx wrangler r2 object put hlog-bundles/${f} --file ${DIR + f} --content-type ${ct} --remote`.nothrow();
  console.log(r.exitCode === 0 ? "✅" : "❌", f);
  if (r.exitCode !== 0) process.exit(1);
}
