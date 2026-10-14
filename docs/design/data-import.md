# data-import — นำเข้า Hadith dataset + build SQLite bundle

> สถานะ: ✅ ทำแล้ว (2026-10-14) — ดู D-021, D-022 · รายงานล่าสุดใน `data/import-*.md`
> สถานะเดิม: ⬜ draft · เฟส 1 · อัปเดต 2026-10-14 · decisions: D-005, D-007

## 0. วิธีรันจริง (ลำดับ)
```
bun scripts/import-six-books.ts          # 6 เล่ม → data/master.sqlite (ล้างและสร้างใหม่)
bun scripts/check-arabic-crosssource.ts  # ตรวจข้อความอาหรับกับ Open-Hadith-Data (รายงานอย่างเดียว)
bun scripts/fetch-hadeethenc.ts          # ดึง HadeethEnc 10 ภาษาเก็บใน RAGDATA (ข้ามที่มีแล้ว)
bun scripts/import-hadeethenc.ts         # จับคู่เลข + คำแปล + คำอธิบาย + หมวด
bun scripts/build-bundle.ts 1            # packs → data/bundles/ + latest.json
```
ไฟล์ต้นทางที่ต้องมี (ไม่อยู่ใน git): `RAGDATA/hadith-dataset/fawazahmed0/{ara,eng}-*.json`, `RAGDATA/hadith-dataset/open-hadith-data/*.csv`

## 1. ทำอะไร
ดึงข้อมูล Hadith (อาหรับ+อังกฤษ+เลข+สถานะ) จากแหล่งที่อนุมัติ → `data/master.sqlite` (source of truth, รันในเครื่อง ไม่มี DB บน server) → bundle + delta ขึ้น R2

## 2. แหล่งข้อมูล — **ทุกแหล่งต้องผ่านอนุมัติใน `SOURCES.md` ก่อน import (D-013)**
| แหล่ง | รูปแบบ | มีอะไร | หมายเหตุ |
|---|---|---|---|
| `fawazahmed0/hadith-api` (GitHub, CDN) | JSON ต่อ collection/edition | อาหรับ + อังกฤษ + เลข + เกรดบางส่วน | ไม่ต้อง API key, ง่ายสุดสำหรับเริ่ม |
| sunnah.com API | REST ต้องขอ key | ครบ, เกรดดี, มี sanad/matn | ขอ key ใช้เวลา — ใช้เสริมทีหลัง |
| (RAGDATA) หนังสือแปลไทย | ไฟล์จากเจ้าของ | คำแปลไทย | mapping เลขต้องตรวจมือ |

ชุดเริ่มต้น (✅ D-011): **ทั้ง 6 เล่ม** Bukhari, Muslim, Abu Dawud, Tirmidhi, Nasa'i, Ibn Majah (~34,000 บท)
- ลำดับ import: Bukhari ก่อน (ใช้ dev/test) → ที่เหลือ
- **Bundle แบ่ง 2 ชั้น:** `core` (Bukhari, ฝังใน app binary ~10 MB gz) + `full` (6 เล่ม ดาวน์โหลดครั้งแรกหลังติดตั้ง แสดง progress, ~40-70 MB ก่อน gzip) · ผู้ใช้ใช้แอปได้ทันทีระหว่างโหลด

## 3. ขั้นตอน (`scripts/`)
1. `import-hadith.ts <collection>` — ดาวน์โหลด JSON → normalize → upsert `hadiths` ใน `data/master.sqlite` (id คงที่: `hash(collection, hadith_no)` หรือ running id ที่ fix แล้วไม่ reassign)
2. `split-sanad.ts` — ถ้าแหล่งไม่แยก sanad/matn: heuristic หา "قال رسول الله" / "عن النبي" ฯลฯ → เติม `matn_ar` · ที่หาไม่ได้ = null (UI fallback แสดง text_ar เต็ม)
3. `compute-meta.ts` — `word_count`, `is_short` (matn_en ≤ 40 คำ)
4. `import-translations.ts <lang> <file>` — จาก RAGDATA → `translations` พร้อม `source_type`, `source_ref`, `status`, `disclaimer_level`
5. `tag-topics.ts` — เฟส 1: seed `topics`/`moods`/`mood_topics` จากไฟล์ YAML ที่เจ้าของตรวจ + แท็ก hadith ด้วย keyword rules (ภาษาอังกฤษ) → เจ้าของ/ผู้รู้ review ภายหลัง · เก็บ `weight` 0-1
6. `build-bundle.ts` — อ่าน master.sqlite → เขียน `hlog-v{N}.sqlite` (schema เดียวกับกลุ่ม A ใน `DATA_MODEL.md`, ไม่มีกลุ่ม B) → gzip → อัปโหลด R2 `bundles/hlog-v{N}.sqlite.gz` + อัปเดต `bundle_meta`
7. `build-delta.ts` — diff v{N-1}→v{N} เป็น JSON ของแถวที่เปลี่ยน (ใช้ `bundle_version` ต่อแถว)

## 4. ข้อมูลที่ใช้
กลุ่ม A ทั้งหมดใน `DATA_MODEL.md`

## 5. API (Hono)
- `GET /bundle/latest` → อ่าน `bundles/latest.json` จาก R2 → `{version, core_url, full_url, size, sha256}` (หรือแอปอ่าน R2 public URL ตรง)
- `GET /delta?from=N` → redirect ไป `deltas/vN-to-vLatest.json` บน R2 (สร้างไว้ล่วงหน้าตอน build) หรือ `{full: true, url}` ถ้าห่างเกิน 5 version

## 6. Edge cases
- เลข Hadith ไม่ตรงกันระหว่างแหล่ง (sunnah.com vs ฉบับพิมพ์) → เก็บ `source` + เพิ่ม `alt_numbers jsonb` ถ้าจำเป็น
- ข้อความอาหรับมี/ไม่มี tashkeel ปนกัน → เก็บตามแหล่ง, ค้นหาใช้ normalized column (ตัด tashkeel) เพิ่ม `text_ar_plain`
- เกรดไม่มี → `unknown` ห้ามเดา
- ขนาด bundle: Bukhari+Muslim อาหรับ+อังกฤษ+ไทยบางส่วน ≈ 15-30 MB ก่อน gzip — ok ฝังในแอปได้ ถ้าเกิน 50 MB ให้ดาวน์โหลดครั้งแรกแทน

## 7. ยังไม่ตัดสินใจ
- ไฟล์คำแปลไทยชุดแรกอยู่ไหน

## 8. เฟสถัดไป
- เฟส 2 เพิ่ม `embedding` ต่อแถว (ไม่ใส่ใน bundle) + `hadith_vocab` ครบ + `audio_url`
