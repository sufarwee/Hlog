# TODO — backlog ทั้งโปรเจกต์ (แยกเฟส)

> งานที่กำลังทำจริงอยู่ `ACTIVE_TASKS.md` · ไฟล์นี้คือภาพรวมทั้งหมด
> ✅ เสร็จ · 🔨 กำลังทำ · ⬜ ยังไม่เริ่ม

## เฟส 0 — วางแผน
- ✅ Concept จาก Gemini draft → `CONCEPT.md`
- ✅ กำหนดเฟส 1 → `ROADMAP.md`
- ✅ ร่าง schema → `DATA_MODEL.md`
- 🔨 โครงสร้างเอกสาร
- ⬜ Confirm stack + decisions ค้าง
- ⬜ รวบรวม RAGDATA (dataset, คำแปลไทย, รูป puzzle)

## เฟส 1 — MVP (รายละเอียด `ROADMAP.md`)
### โครง
- ⬜ Bun monorepo (apps/mobile, apps/web, apps/api, packages/db, packages/core)
- ⬜ Drizzle schema ครบทุกตารางใน `DATA_MODEL.md` (รวมที่ยังว่าง)
- ⬜ Import Hadith dataset (`design/data-import.md`)
- ⬜ แท็ก topics + moods ชุดแรก
- ⬜ SQLite bundle builder + delta update API
- ⬜ Deep link scheme
### Mobile
- ⬜ Reader: อาหรับ/อังกฤษ/ไทย + progressive disclosure (`design/reader.md`)
- ⬜ IG mode
- ⬜ ค้นหา (ข้อความ + เลข)
- ⬜ Motto ประจำวัน + quote image share
- ⬜ หน้าเปิดแอป: สุ่ม / ถามอารมณ์ → แนะนำ (`design/recommendation.md`)
- ✅ แจ้งเตือน 1-5 ครั้ง + ปุ่ม 5 เวลาละหมาด (ยังไม่ทดสอบเครื่องจริง)
- ✅ Quiz 3 ระดับ (`design/quiz.md`)
- ✅ บัตรหะดีษ + SRS (Vocab Vault ⬜ รอแหล่งพจนานุกรม D-028)
- ✅ Puzzle ต่อภาพ 8 ภาพ (`design/puzzle.md`)
- ✅ Bookmark + โฟลเดอร์ + โน้ต
- ⬜ Auth + settings
### API / Web
- ⬜ Hono: bundle, delta, quote image, deep link landing
- ⬜ Astro: หน้า Hadith ทุกบท (SEO) + landing
### ปล่อย
- ⬜ EAS build → TestFlight / Play internal
- ⬜ Cloudflare Pages + Workers deploy

## เฟส 2 — เรียนภาษาลึก + ชุมชน
- ⬜ Tap-to-translate รายคำ + รากศัพท์ (`design/vocab-roots.md`)
- ⬜ Vector search ข้ามภาษา (`design/search.md`)
- ⬜ Crossword EN/AR ตามหมวด (`design/crossword.md`)
- ⬜ Crowdsourcing แปล + vote + verify (`design/crowdsourcing.md`)
- ⬜ YouTube feed + transcript + ป้าย auto-sub (`design/youtube.md`)
- ⬜ Streak / XP / Tree of Knowledge (`design/gamification.md`)
- ⬜ Widgets, Zen mode, คำสั่งเสียง
- ⬜ ภาษาท้องถิ่นเพิ่ม: ลาว เวียดนาม พม่า กัมพูชา จีน ญี่ปุ่น

## เฟส 3 — E-book Library
- ⬜ `packages/ebook` reader (หน้าต่อหน้า / บรรทัดต่อบรรทัด) (`design/ebook.md`)
- ⬜ DRM: chunk + encrypt + watermark (`design/ebook-drm.md`)
- ⬜ หน้าร้านบนเว็บ + reader-app entitlement ของ Apple
- ⬜ Tiered publishing + invite-only ไทย

## เฟส 4 — รายได้ / ขยาย
- ⬜ Ads (AdMob blocking controls) / Premium / Donate
- ⬜ Desktop Windows (Tauri) → Microsoft Store
- ⬜ มาเลย์/อินโด ผ่าน API
