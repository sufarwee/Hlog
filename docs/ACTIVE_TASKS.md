# ACTIVE TASKS — กำลังทำ / ค้าง / ติด

> เก็บไว้สั้นๆ ไม่เกิน ~10 รายการ · เสร็จแล้วลบและย้ายไป `CHANGELOG.md` · งานระยะยาวอยู่ `TODO.md`
> อัปเดต: 2026-10-14

## กำลังทำ
- ✅ เสร็จแล้ว: monorepo, schema, auth API (Google/Apple/MS/LINE โค้ดพร้อม รอ secret), theme tokens
- ✅ `/me/sync` `/me/profile` `DELETE /me` + profile อัตโนมัติ (design/sync.md)
- ✅ ตรวจแหล่ง S-2, S-3 แล้ว (ผลใน SOURCES.md) · S-1 sunnah.com ยังไม่ได้ตรวจ (ต้องขอ key; ไม่จำเป็นถ้าใช้ S-2)
- ✅ เจ้าของยืนยัน IslamHouse/HadeethEnc น่าเชื่อถือ
- [ ] **รอเจ้าของตอบ Q1-Q9** (SOURCES.md) ก่อน import · **เจ้าของเปิด GitHub issue ขอ API key ที่ `sunnah-com/api`** (ร่างข้อความใน SOURCES.md) + อ่าน sunnah.com/about เอง · เจ้าของระบุรายชื่อผู้ให้เกรดที่ยอมรับ (Q7)
- [ ] แอป Expo: onboarding (login → setup) + theme + 4 แท็บ + local DB/sync client
- ✅ import 6 เล่ม + HadeethEnc + build packs (D-021/D-022)
- ✅ แอปใช้ embedded.db (base+ไทย) ผ่าน SQLiteProvider · หน้าอ่าน/ประจำวัน/สุ่ม/อารมณ์ ใช้ข้อมูลจริง
- [ ] ดาวน์โหลด pack ภาษาอื่น (vi, zh, …) แล้ว ATTACH — ตอนนี้ภาษาอื่นแสดงอังกฤษ + ข้อความแจ้ง
- [ ] ลดขนาด embedded.db (22.8 MB: ย้าย FTS ไปสร้างในเครื่อง)
- ✅ bookmark+โฟลเดอร์+โน้ต, บัตรทบทวน (SRS), ควิซ 3 ระดับ, ต่อภาพ 8 ภาพ, แจ้งเตือน 1-5 ครั้ง+เวลาละหมาด (D-028..030)
- [ ] **sync ข้อมูลผู้ใช้ขึ้น D1** (client): bookmark/บัตร/เวลาแจ้งเตือน/คะแนน มี dirty flag + id deterministic พร้อมแล้ว · ต้องเพิ่มตาราง `cards` ฝั่ง server (me.ts) 
- [ ] IG mode, ค้นหา, crossword, ภาพต่อภาพเพิ่ม (15 ภาพตามแผน), หะดีษถูกจริงในเกมทายเลขเมื่อได้ข้อมูลครบ 6 เล่ม (ตอนนี้ฝังเฉพาะชุดคัดสรร)
- [ ] เปิดแจ้งเตือนจากการแตะ → หน้าอ่านด้วยโหมดตามอารมณ์/สุ่ม (ตอนนี้ไปหน้าอ่านเฉยๆ)
- [ ] ทดสอบบนมือถือจริงด้วย Expo Go (เจ้าของ)
- [ ] `/bundle/latest` (เสิร์ฟ latest.json + packs จาก R2)
- [ ] import Hadith (ติด: รออนุมัติแหล่งใน SOURCES.md)

- ✅ ปุ่มดาวน์โหลดข้อมูลเสริม (full + en-sunnah) — เหลือทดสอบบนเครื่องจริง + เจ้าของสร้าง R2 bucket (`bunx wrangler r2 bucket create hlog-bundles` แล้ว `bun scripts/upload-bundles.ts`) · ดู design/packs.md
- [ ] ตรวจ 17 คู่ที่ HadeethEnc อาจผูกเลขผิดบท (data/import-sunnah-english.md)
- [ ] ปรับปรุงการจับคู่ sunnah.com อังกฤษ (ตอนนี้ ~75%; ที่เหลือสำนวนอาหรับต่างกัน) · นะวะวีย์ที่เหลือ 10 บท

- ✅ รอบ ข เสร็จ (docs/design/practice-reels.md) — **เจ้าของต้องสร้าง key Microsoft Translator** (docs/SETUP-TRANSLATOR.md) ไม่งั้นความหมายคำศัพท์เป็นคุณภาพต่ำ · เหลือ: ชุดภาษาอื่นดาวน์โหลดได้, ตรวจเสียงพูด (ต้อง build จริง), ซิงก์ reels/highlights ขึ้นเซิร์ฟเวอร์
- ✅ รอบ ค เสร็จ (docs/design/puzzle-games-v3.md; ชุดภาพประวัติศาสตร์ 36 ภาพ — ขาด muqaddimah/optics ที่ค้นภาพไม่เจอ, ตัดกะอ์บะฮ์ออกเพราะมีฝูงชน, มีคนตัวเล็กไกลๆ ในภาพ sankore/samarkand/kairouan) — **รอเจ้าของ**: (1) แหล่งภาพท่าละหมาดที่ผู้รู้ตรวจแล้ว (2) รายชื่อปราชญ์ร่วมสมัยที่อนุมัติ (3) ยืนยันสมมติฐาน "ไม่ใช้ภาพใบหน้าคน" (4) ตรวจเรื่องราวในชุดภาพ + ภาพที่ไม่ถูกใจ → ผมเปลี่ยนให้ · เหลือ: ปริศนาอักษรไขว้ (เฟส 2), แต้มต้องตรวจฝั่งเซิร์ฟเวอร์ก่อนเปิดแลกจริง · **รอบ ง**: ห้องสมุด e-book + ชั้นหนังสือ + อาสาเสียง + โปรไฟล์สถิติ
- [ ] ยืนยันบนเครื่องจริง: ท่าปัดกลับ iPhone, Android (NavigationBar/Rail/Predictive Back), แชร์การ์ดภาพ, เสียงอ่านอาหรับ, ปุ่มดาวน์โหลดชุดข้อมูลเสริม
- [ ] ค้นหาข้อความหะดีษ (FTS) — ตอนนี้มีเฉพาะ "ไปที่เลข" ในหน้าอ่านตามเล่ม

## ถัดไป (เริ่มได้เลย — Opus)
- [ ] **ตรวจแหล่งข้อมูล S-1, S-2, S-3 ตามขั้นตอนใน `SOURCES.md` → ส่งเจ้าของอนุมัติ** (ทำก่อน import)
- [ ] สร้าง Bun monorepo + `packages/db` schema ตาม `DATA_MODEL.md`
- [ ] script import Hadith 6 เล่ม → `data/master.sqlite` (เริ่ม Bukhari)
- [ ] script build SQLite bundle (core + full)
- [ ] Hono: `/bundle/latest`, `/delta`, `/me/*` (bookmarks, vault, slots, events batch) + Better Auth

## ตอบแล้ว (2026-10-14)
- ✅ Stack ตามที่เสนอ (D-003) · ✅ Cloudflare ล้วน: D1 + Better Auth แทน Supabase (D-014 แทน D-004) · กฎ portability (D-010) · ✅ Hadith ทั้ง 6 เล่ม (D-011)

- ✅ Bookmark/login/ภาษา + puzzle อยู่เฟส 1 · ภาพ puzzle ให้ระบบสร้าง (D-012) · แหล่งคำแปลทุกแหล่งต้องอนุมัติก่อน (D-013 → `SOURCES.md`)

## Blocked — รอเจ้าของ
00000. **หนังสือไทย 9 เล่ม (S-11)**: ขอใบอนุญาตสำนักพิมพ์ + ตัดสินว่าจะแสดงแบบไม่มีเลข หรือหาคนช่วยยืนยันเลข
000. **ตรวจหะดีษตามอารมณ์ ★สำคัญ** — ระบบส่งเฉพาะบทที่ตรวจแล้ว (6-12 บท/อารมณ์) ยังน้อย: ดูผู้สมัคร ❔ ใน `data/mood-ranking.md` แล้วติ๊กใน `data/review/moods.md` · **ตรวจไอคอนบนมือถือจริง** (🌫️ แสดงเป็นกล่องเทาในเบราว์เซอร์ทดสอบ) · (เดิม: ใน `data/review/moods.md`) · **ตรวจการทับศัพท์ชื่อผู้รู้** ใน `data/seed/graders.json` · **ตรวจข้อความปลอบใจ** ใน `data/seed/moods.json` · **Q7 ผู้ให้เกรดหลัก** (ตอนนี้บทที่ผู้รู้เห็นต่างแสดง "ผู้รู้ให้เกรดต่างกัน")
00. **โลโก้** (ตอนนี้ wordmark) · **โดเมน hlog.app** (ยังไม่ได้จด?) · **หน้า เงื่อนไข/ความเป็นส่วนตัว** ก่อนส่ง store
0. **สมัครบัญชีเพื่อเปิด login แต่ละแบบ** (ดู D-016): LINE Login channel (th), Google OAuth client, Apple Developer, Microsoft Entra app
0.1 `wrangler d1 create hlog` แล้วใส่ database_id ใน `apps/api/wrangler.jsonc` (ต้อง login Cloudflare ครั้งแรก)
1. **แหล่งข้อมูล** — agent ต้องตรวจ S-1..S-3 ใน `SOURCES.md` แล้วส่งให้เจ้าของดู **ก่อน import ใดๆ** (ทำ monorepo/schema ไปพลางได้)
2. **ภาพ puzzle ชุดแรก** — generate แล้วให้เจ้าของดูก่อนเข้า bundle
