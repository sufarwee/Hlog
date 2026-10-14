# packs — ข้อมูลเสริมที่โหลดเพิ่ม (หะดีษครบทุกบท / อังกฤษครบทุกบท)

> สถานะ: ✅ โค้ดครบ (core ทดสอบกับ DB จริง, bundle iOS+Android ผ่าน) · ⚠ ยังไม่ทดสอบดาวน์โหลด/ATTACH บนเครื่องจริง · อัปเดต 2026-10-14

## 1. ทำอะไร
แอปฝังชุดคัดสรร (~2,300 บท, 23 MB) · ผู้ใช้กด "ดาวน์โหลด" ในแท็บ ฉัน → ข้อมูลเสริม เพื่อรับ
- **full** (16.3 MB gz): ตัวบทอาหรับ+เลข+เกรดของหะดีษที่เหลือ → รวมเป็น 34,842 บท
- **en-sunnah** (6.8 MB gz): คำแปลอังกฤษ ~25,500 บท (ที่มา Sunnah.com) · **ต้องมี full ก่อน**

## 2. Flow
`GET {BUNDLE_URL}/latest.json` → หา pack → ดาวน์โหลด `<name>-vN.sqlite.gz` (เช็คขนาดตรง `gzBytes`) → fflate แตกไฟล์ → เขียนลง `SQLite.defaultDatabaseDirectory/pack-<id>.db` → `ATTACH … AS pack` → `mergeAttachedPack` (insert or replace ทุกตาราง + เติม FTS) ใน transaction → `DETACH` → ลบไฟล์ → เก็บ id ลง kv `packs:installed`
## 3. โค้ด
- `packages/core/src/packs.ts` (PACKS, installable, mergeAttachedPack) + `packs.test.ts` (ใช้ pack จริง)
- `apps/mobile/src/lib/packs.ts` (+ `.web.ts` สตับ) · `components/PacksCard.tsx` (+ `.web.tsx`)
- API `GET /bundle/:file` อ่านจาก R2 binding `BUNDLES` (อนุญาตเฉพาะ latest.json / *-vN.sqlite.gz) · `scripts/upload-bundles.ts` · `scripts/serve-bundles.ts` (แทน R2 ตอนทดสอบ)
## 4. ทดสอบในเครื่อง
`bun scripts/build-bundle.ts 1` → `bun scripts/serve-bundles.ts` → รันแอปด้วย `EXPO_PUBLIC_BUNDLE_URL=http://<IP เครื่อง>:8790` → แท็บ ฉัน → ดาวน์โหลด
## 5. ขึ้น production
`bunx wrangler r2 bucket create hlog-bundles` → `bun scripts/upload-bundles.ts`
## 6. ค้าง
- ตรวจ sha256 (ตอนนี้เช็คแค่ขนาด + แตกไฟล์ได้) · ติดตั้งซ้ำทำให้แถวค้นหาซ้ำ (ไม่กระทบผลลัพธ์) · pack ภาษา (vi, zh, …) ใช้กลไกเดียวกันได้: เพิ่มใน PACKS + ให้ HadithProvider ถือว่าภาษาที่ติดตั้งแล้วอยู่ใน main · แตกไฟล์ full ใช้หน่วยความจำ ~60 MB (ควรทดสอบเครื่องเก่า)
