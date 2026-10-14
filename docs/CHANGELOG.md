# CHANGELOG

> บรรทัดเดียวต่อการเปลี่ยนแปลง ใหม่สุดอยู่บน · รูปแบบ: `YYYY-MM-DD · ส่วน · สิ่งที่ทำ`

- 2026-10-15 · games · **รอบ ค**: ต่อภาพชุดประวัติศาสตร์อิสลาม (ภาพจริง Wikimedia + ข้อความ Wikipedia + ที่มา) แบบสลับช่อง 9/16/25 และ **จิ๊กซอว์ชิ้นจริง** · **จับผิดภาพ** · แต้มสะสมมีเพดานรายวัน + การ์ด "แต้มของฉัน" (รางวัลตัวอย่าง) · แต้มจากแบบทดสอบ/ฝึกภาษา/Reels/มอตโต · core: jigsaw/spotdiff/points · 135 tests · ท่าละหมาดพักรอแหล่งภาพ
- 2026-10-15 · ui · **รอบ ข**: ฝึกภาษาด้วยหะดีษ (ใบ้บริบท/คำศัพท์, ลองแปล+โน้ต, เฉลย, คู่ภาษา, ฟังประโยค/ช้า, คำอ่านอาหรับ) · แตะคำในหน้าอ่านแปลในแอป (แปลโดยเครื่อง) · **Motto Mode** · **Reels** (วลีสั้น, โน้ต, วาด, Reels ของฉัน) · API `/tr` แปลคำผ่านตัวกลาง (D-034) · core: chunkPhrases/introCount/dailySet/reels · 120 tests
- 2026-10-15 · ui · **รอบ 0 + รอบ ก (ตาม shape-v2 + audit)**: นำทางแยกตาม OS (iPhone แคปซูลกระจก / Android Material bar+rail), Predictive Back, แถบเลื่อนขนาดตัวอักษร, ขนาดแตะ 44/48, คลังเป็น FlatList, แตกชุดข้อมูลแบบไม่ค้าง, blur เฉพาะพื้นผิวลอย · หน้าอ่าน: หัวกะทัดรัด, โหมดอ่าน 5 แบบ, แชร์ (ข้อความ+การ์ดภาพ), ปุ่มเสียง (อาหรับ/อังกฤษ/ท้องถิ่น), อ่านตามเล่ม→เล่มย่อย→หะดีษ (ตาราง book_sections 336 เล่มย่อย) · 110 tests · เปลี่ยนคะแนน audit 11/20 (แก้ P1 ครบ ยกเว้นต้องยืนยันบนเครื่องจริง)
- 2026-10-14 · games · **บัตรทบทวน SRS, ควิซ 3 ระดับ (สร้างโจทย์จากข้อมูลจริง), ต่อภาพ 8 ภาพ (วาดด้วยโค้ด), bookmark+โฟลเดอร์+โน้ต, แจ้งเตือน+เวลาละหมาด** · ที่เก็บข้อมูลผู้ใช้ในเครื่อง (user.db, พร้อม sync) · core: srs/puzzle/notify/quiz/userdata · 87 tests · bundle iOS+Android ผ่าน · เจอ/แก้: ตัวช่วยทดสอบผูก __DEV__ (build จริงไม่ทำงาน), กรอบช่องต่อภาพกินพื้นที่ภาพ, ตัวเลือกควิซไม่มีสี (D-028..030)
- 2026-10-14 · feature · **ถามอารมณ์แบบรู้เจตนา (D-027):** โมเดลความหมาย e5-base จัดอันดับ + Claude ตรวจผู้สมัคร 280 บท + ส่งเฉพาะบทตรวจแล้ว + never_serve + จำบทที่เห็น + ป้ายเจตนา · **ไอคอนปลอดภัย (D-026)** + test ห้ามมือ/ท่าทางคน/ZWJ + อาหรับแยกบล็อก · แก้ 3 บั๊ก (ซ้ำ, ลำดับเจตนา, ดัชนีเลื่อน) · tools/embed · 64 tests
- 2026-10-14 · feature · อารมณ์ 11 แบบ + ไอคอน + ข้อความปลอบใจ + Claude คัดบทให้ (D-023) · เกรดทุกผู้ตรวจพร้อมชื่อไทย(อังกฤษ) แสดงทันทีเมื่อเห็นต่าง (D-025) · ตาราง graders + collections.compiler_* + moods.comfort_* · gradeTextTh · test 54 ข้อ · แก้บั๊กอาหรับปนบรรทัดไทย
- 2026-10-14 · mobile · ต่อข้อมูลจริง: embedded.db + SQLiteProvider (web พรีวิวใช้ sql.js), HadithReader/HadithCard/หน้า /hadith/[id], แท็บอ่าน (ประจำวัน+สุ่ม/อารมณ์) · core/repo.ts + test บน pack จริง (52 tests) · อารมณ์แบบคนคัด (D-023, data/review/moods.md) · สะกดตาม HadeethEnc (D-024) · ภาพหน้าจอยืนยัน Bukhari 5027/5641 เลขถูก
- 2026-10-14 · data · public schema (hadiths, hadith_grades, translations, explanations, hadith_links, topics …) · import 6 เล่ม 34,153 บท (fawazahmed0 อาหรับ/เลข/เกรด) · ตรวจข้ามแหล่งกับ OHD · fetch+import HadeethEnc 10 ภาษา (81% จับคู่เลขได้) · build packs (ฝังในแอป 3.46 MB) · core: arabic/grades/ids + tests (D-021, D-022)
- 2026-10-14 · sources · ตรวจ archive.org 2 item (แผน B): สแกน+OCR อาหรับพัง / อีก item คือ copy ของ sunnah.com 2016 → ❌ ไม่ใช้นำเข้า · แผน B จริง = Open-Hadith-Data + HadeethEnc · ร่าง issue ขอ key sunnah.com ตรงแบบฟอร์ม 6 ข้อ
- 2026-10-14 · sources · เจ้าของยืนยัน IslamHouse เชื่อถือได้ · ค้น GitHub: ไม่มี dataset หะดีษไทยจริง (repo ภูมิภาคของ IslamHouse = README อย่างเดียว; adisakwong = แปลเครื่อง ❌) · หนังสือไทย IslamHouse 146 เล่ม/เกี่ยวหะดีษ 65 · ตัวเต็ง 40 หะดีษนะวะวีย์ [292014] · Q9
- 2026-10-14 · sources · ตรวจลิงก์ 4 ตัวของเจ้าของ: IslamHouse hub (=ตระกูล hadeethenc, หนังสือไทย 146/ลาว 36), hadithapi.com (ไม่แนะนำ), sunnah.com (ติด Cloudflare), Postman (=hadeethenc) · เจอ: ชื่อไทยสระซ้ำ, หนังสือเป็น PDF, อังกฤษ 6 เล่มเป็นลิขสิทธิ์ (Muhsin Khan/Siddiqui), เกรดหลายผู้ตรวจ → hadith_grades · Q6-Q8
- 2026-10-14 · mobile · แอป Expo (SDK 57): onboarding login ข้ามได้ → ตั้งค่า, ธีม 6 แบบ, 4 แท็บ, หน้าอ่านตาม reader.md · typecheck ผ่าน, iOS bundle ผ่าน, ถ่ายภาพจริงผ่าน Chrome (scripts/shot.ts) · แก้บั๊ก: await getCookie, แท็บล่างไม่มีชื่อ
- 2026-10-14 · sources · ตรวจ hadeethenc + fawazahmed0 ด้วยข้อมูลจริง (3,574 บท; th 846; ไม่มี lo) · แก้ตัวเลข ~1,000 ที่ผมประเมินผิดเอง · D-020 (เสนอ) · SOURCES.md คำถาม Q1-Q5
- 2026-10-14 · api · /me/profile, /me/sync (LWW, cursor เวลา server, id deterministic, chunk ตามขีดจำกัด D1), DELETE /me + profile อัตโนมัติ · schema ใหม่ PK(user_id,id)+synced_at · scripts/e2e-api.ts 26 ข้อผ่าน (เจอและแก้บั๊ก echo แถวที่เพิ่ง push)
- 2026-10-14 · core · onboarding state machine + sync rules (37 tests) · D-019 login หน้าแรกข้ามได้
- 2026-10-14 · core/design · D-018: brand.ts (wordmark ชั่วคราว), loginOrder/loginFlow + tests (25 tests), design/auth-login.md
- 2026-10-14 · design · D-017: หน้าอ่านหะดีษใหม่ (อาหรับ|อังกฤษ ซ้าย-ขวา, ซ่อนอังกฤษ, ท้องถิ่นล่าง, แถบเตือนแดง), ตาราง explanations, พันธกิจ, เกม 3 หมวด · core: token notice/onNotice + games registry (15 tests)
- 2026-10-14 · api · Hono + Better Auth: Google/Apple/Microsoft/LINE(generic-oauth) · providers เปิดตาม secret · **ตัด Phone/SMS ออก (เสียเงิน)**
- 2026-10-14 · core · theme tokens 6 ธีม (60:30:10) + test contrast · design/ui-system.md · D-015, D-016
- 2026-10-14 · repo · สร้าง Bun monorepo (apps/api, packages/db, packages/core) + Drizzle schema + migration แรก
- 2026-10-14 · decisions · **D-014 เปลี่ยนเป็น Cloudflare ล้วน (D1 + Better Auth) ยกเลิก Supabase/D-004** · แก้ ARCHITECTURE, STACK_EXPLAINED, DATA_MODEL, design docs
- 2026-10-14 · decisions · D-012 ภาพ puzzle ให้ระบบสร้าง, D-013 แหล่งข้อมูลต้องอนุมัติก่อน → SOURCES.md · เพิ่ม STACK_EXPLAINED.md
- 2026-10-14 · decisions · เจ้าของ confirm stack (D-003), Supabase แทน D1 (D-004), กฎ portability ไป VPS (D-010), Hadith 6 เล่ม + bundle 2 ชั้น (D-011)
- 2026-10-14 · docs · design docs เฟส 1 ครบ 7 ส่วน (data-import, reader, recommendation, notifications, quiz, flashcard, puzzle) + HANDOFF ใน CLAUDE.md + .gitignore
- 2026-10-14 · docs · วางโครงสร้างเอกสารทั้งหมด (CLAUDE.md, STATE, ACTIVE_TASKS, TODO, DECISIONS, MEMORY, GLOSSARY, ARCHITECTURE, DATA_MODEL, design/)
- 2026-10-14 · docs · ROADMAP.md (เฟส 1) และ DATA_MODEL.md แยกจากกัน
- 2026-10-14 · docs · CONCEPT.md สรุปจาก Gemini draft
- 2026-10-14 · repo · เปลี่ยนชื่อโฟลเดอร์ hloghadith → hlog
