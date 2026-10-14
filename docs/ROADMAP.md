# ROADMAP — เฟสและฟีเจอร์

> อัปเดต 2026-10-14 · schema อยู่ `DATA_MODEL.md` · backlog ละเอียดอยู่ `TODO.md`
> หลัก: **เฟส 1 ทำน้อย แต่โครงสร้างรองรับทุกเฟส**

## เฟส 1 — MVP (ฟีเจอร์ที่ผู้ใช้เห็น)

### 1. อ่าน Hadith + คำแปล → `design/reader.md`
- 3 ชั้น: อาหรับ → อังกฤษ → ภาษาท้องถิ่น (เริ่มที่ **ไทย**)
- ทุกบทมี ชื่อคัมภีร์ + เลข + สถานะ + แหล่ง
- ป้ายที่มาคำแปล (หนังสือ/ผู้รู้ Verified/ยังไม่ตรวจ) + disclaimer "ควรศึกษาจากอาหรับเป็นหลัก"
- ภาษาท้องถิ่นอยู่ด้านล่างเต็มความกว้าง + **แถบเตือนแดง** ทุกครั้ง (D-017) · มีตัวเลือกซ่อนไว้ก่อนสำหรับโหมดฝึกภาษา
- เลื่อนปกติ หรือ **IG mode** ปัดทีละบท
- ค้นหา: ข้อความอังกฤษ/ไทย + เลข Hadith

### 2. Motto — Hadith ประจำวัน → `design/recommendation.md`
- 1 บท/วัน จากหมวด universal + is_short · แชร์เป็นรูป + ลิงก์

### 3. เปิดแอปมาเจออะไร → `design/recommendation.md`
- ตั้งได้: **สุ่ม Hadith** หรือ **ถามอารมณ์** (6 emoji) → แนะนำ 1-2 บท
- เฟส 1 rule-based (D-008)

### 4. แจ้งเตือน → `design/notifications.md`
- ตั้ง 1-5 ครั้ง/วัน เวลาเอง · ปุ่ม "แนะนำตาม 5 เวลาละหมาด" คำนวณจากตำแหน่ง
- ข้อความเปลี่ยนตามช่วงเวลา · กดแล้วเข้า flow ข้อ 3 อ่าน 2 บท

### เกม — แท็บ "เล่น" แบ่ง 3 หมวด (`packages/core/src/games.ts`): **ทั่วไป** (quiz, flashcard) · **เด็ก** (puzzle) · **คั่นเวลา** (crossword — เฟส 2)

### 5. Quiz → `design/quiz.md`
- ทายหมวด / สถานะ / เลข Hadith (3 ระดับ) ปรนัย · generate จาก metadata · มี hint

### 6. Flashcard + Vocab Vault → `design/flashcard.md`
- ศัพท์จาก Hadith ที่อ่าน · เซฟเข้า vault · SRS อย่างง่าย

### 7. Puzzle ต่อภาพ (เด็กเล็ก) → `design/puzzle.md`
- 3×3 / 4×4 · ท่าละหมาด, ท่านอน, การกิน, มัสยิด/สถานที่ · ต่อเสร็จพลิกโชว์ Hadith สั้น · ~10-20 ภาพ

### 8. พื้นฐาน (เสนอเพิ่ม — รอ confirm)
- Bookmark + โฟลเดอร์ + โน้ต · Login (ใช้ไม่ login ได้, sync ต้อง login) · ตั้งค่าภาษา

### ❌ ไม่อยู่ในเฟส 1
Crossword · YouTube · Crowdsourcing · Tap-to-translate รายคำ/รากศัพท์ · เสียง · Tree/streak/XP · Widgets · Zen · E-book · Ads/Premium · Desktop · ภาษาอื่นนอกจากไทย

## เฟส 2 — เรียนภาษาลึก + ชุมชน
Tap-to-translate + รากศัพท์ · Vector search · Crossword EN/AR · Crowdsourcing + verify · YouTube feed · Streak/XP/Tree · Widgets/Zen/เสียง · ภาษาท้องถิ่นเพิ่ม

## เฟส 3 — E-book Library
`packages/ebook` · reader 2 โหมด · DRM · หน้าร้านเว็บ · tiered publishing · invite-only ไทย

## เฟส 4 — รายได้ / ขยาย
Ads (blocking controls) · Premium · Donate · Desktop (Tauri) · มาเลย์/อินโด

## ลำดับทำจริงเฟส 1
1. Monorepo + `packages/db` schema ครบ
2. Import dataset → Postgres → SQLite bundle
3. คำแปลไทยชุดแรก (ต้องการไฟล์จาก RAGDATA)
4. topics + moods ชุดแรก (Claude draft → เจ้าของตรวจ)
5. Mobile: reader + IG mode + motto + เปิดแอป + bookmark
6. แจ้งเตือน + เวลาละหมาด
7. Quiz → Flashcard → Puzzle
8. Web: หน้า Hadith SEO + deep link landing
9. TestFlight / Play internal
