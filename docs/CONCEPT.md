# Hlog — ความเข้าใจโปรเจกต์ (ฉบับ Claude)

> สรุปจาก `~/Downloads/draft-conversation-hlog.md` (คุยกับ Gemini 14 ต.ค. 2026, 25 รอบ)
> สถานะ: **ยังเป็น concept** — รอคุณวีเสริม/แก้ ก่อนเริ่มวางโครงสร้างจริง
>
> สัญลักษณ์: ✅ = คุณตัดสินใจ/ยืนยันแล้ว · 💡 = Gemini เสนอ ยังไม่ได้ confirm · ❓ = ยังค้าง

---

## 1. Hlog คืออะไร

**แอป Hadith สำหรับคนต่างศาสนิก (non-Muslim) ในเอเชีย** ที่รวม 4 อย่างไว้ด้วยกัน:

1. **อ่าน Hadith** จากแหล่งน่าเชื่อถือ มีเลขกำกับ + สถานะ (ซอฮีฮฺ/ฮะซัน/ดะอีฟ)
2. **เรียนภาษา** (อาหรับ + อังกฤษ) ผ่าน Hadith แบบค่อยๆ เปิดคำแปล
3. **เกม** (flashcard, quiz, puzzle, crossword) ให้คนกลับมาทุกวัน รวมถึงเด็กเล็ก
4. **E-book library** สไตล์ Plex — หนังสือศาสนาภาษาท้องถิ่น (ขาย/แจกฟรี) อ่านในแอปเท่านั้น

**ชื่อ:** ✅ **Hlog** (Hadith + Log ล้อกับ Blog/Vlog) · ผู้ใช้ = **Hlogger**
**Tagline (ใช้อยู่ใน `brand.ts`):** "Hlog: Log Hadith on your daily wisdom" — Gemini เสนอปรับเป็น "Log your daily wisdom from Hadith" ❓ ยังไม่ได้เลือก
**ชื่อบน Store (draft):** `Hlog: Hadith, Quiz & Books` + subtitle `Daily Motto & IG-Style Reader` ❓

---

## 2. กลุ่มเป้าหมาย

| กลุ่ม | หมายเหตุ |
|---|---|
| ✅ non-Muslim ในไทย เวียดนาม ญี่ปุ่น ลาว กัมพูชา พม่า จีน | ตลาดหลัก |
| ✅ ครู / พ่อแม่ โหลดเล่นเกมกับลูก | เหตุผลสำคัญที่ต้องเป็น mobile app ไม่ใช่ web อย่างเดียว |
| ✅ เด็กเล็ก | ผ่าน puzzle ต่อภาพ |
| 💡 นักศึกษาศาสนา / สายท่องจำ | ผ่านเกมทายเลข Hadith |

---

## 3. ภาษา

- **ภาษาหลัก:** อาหรับ (ชั้น 1) + อังกฤษ (ชั้น 2) — เสมอ
- **ภาษาที่ 3 (ท้องถิ่น):** ✅ ไทย ลาว เวียดนาม พม่า กัมพูชา จีน ญี่ปุ่น · มาเลย์/อินโด ❓ อาจมาทีหลังผ่าน API
- **หลักการสำคัญ (✅ ย้ำหลายครั้ง):** ทุกคำแปลต้องมี disclaimer *"ควรศึกษาจากภาษาอาหรับเป็นหลัก"* · คำแปลที่ตรวจทานแล้วจากคนน่าเชื่อถือ/เว็บน่าเชื่อถือ → badge Verified
- **ที่มาของคำแปลภาษาท้องถิ่น (✅ ต้องใส่และควรอยู่ต้นๆ ของ feature list):**
  1. แปลจาก **หนังสือศาสนาภาษาท้องถิ่น** ที่มีอยู่แล้ว (นำเข้าเนื้อหาโดยตรง)
  2. ผู้ใช้ช่วยแปล (crowdsourcing) + peer review + scholar verify
  3. API (มาเลย์/อินโด ในอนาคต)

---

## 4. ฟีเจอร์ (จัดกลุ่ม)

### 4.1 อ่านและแปล Hadith (core)
- ✅ **Local Language Translation** — แปล Hadith เป็นภาษาท้องถิ่น + นำเข้าจากหนังสือ
- ✅ **แหล่งข้อมูล** — Sunnah.com API / dump จาก GitHub (เช่น `fawazahmed0/hadith-api`) → import ลง DB เราเอง ห้ามแก้ไขต้นฉบับ มี collection / book / number / grade ครบ
- ✅ **Divided Reader (IG Mode)** — อ่านทีละหน้าจอ ปัดซ้าย-ขวาเหมือน IG Story (คุณบอก "ทีเด็ด")
- ✅ **Progressive Disclosure** — ขั้น 1 เห็นแค่ อาหรับ+อังกฤษ → ขั้น 2 กดดูศัพท์รายคำ → ขั้น 3 เปิดคำแปลทั้งประโยค
- ✅ **ค้นหาข้ามภาษา** — DB เป็นอาหรับ/อังกฤษ แต่พิมพ์ไทยต้องเจอ → 💡 vector search (pgvector) หรือ query translation
- 💡 Tap-to-translate แบบ Kindle + รากศัพท์ (Root words S-L-M → Salam, Islam)
- 💡 Karaoke / transliteration วิ่งตามเสียง
- ✅ **YouTube feed** — คลิปที่เกี่ยวข้องกับ Hadith นั้น + ถอด subtitle มาฝึกภาษา **ต้องดอกจันใหญ่** ถ้าเป็น auto-sub (🟢 verified / 🟡 auto)

### 4.2 เกมและ quiz
- ✅ Flashcard (spaced repetition) · Quiz ศัพท์ / เติมคำ / ข้อคิด
- ✅ **เกมทายเลข Hadith** — ฟังเสียงหรืออ่านตัวอักษร → ทายหมวด / สถานะ / **เลข Hadith (หลัก)** มี hint
- ✅ **Puzzle ต่อภาพ (เด็กเล็ก)** — ภาพท่าละหมาด, ท่านอนแบบนบี, มารยาทการกิน, สถานที่สำคัญของศาสดา, มัสยิดดัง/สวย → ต่อเสร็จพลิกโชว์ Hadith สั้นๆ
- ✅ **ต่อคำศัพท์ / Crossword** — อังกฤษ และอาหรับ (❓ อาหรับทำได้ไหม — Gemini บอกทำได้ด้วย drag & drop letter blocks + แสดง tashkeel) · มีใบ้คำ · เล่นคั่นเวลาทั่วไป หรือ**เลือกหมวดได้** เช่น job interview
- 💡 Tree of Knowledge (เลี้ยงต้นไม้แบบ Forest/Tamagotchi)
- 💡 Leaderboard, XP, badge
- 💡 เขาวงกตคุณธรรม (Path of Wisdom) — คุณไม่ได้เลือกข้อนี้ (เลือกแค่ puzzle 1, 2)

### 4.3 ใช้ทุกวัน (habit)
- ✅ **Motto / Hadith of the Day**
- ✅ **แจ้งเตือน 5 เวลา (หลังละหมาด)** ศึกษา 2 Hadith แบบสุ่มหรือถามอารมณ์ → 💡 Gemini เสนอ rebrand เป็น "5 Mindful Moments" ให้ non-Muslim ไม่รู้สึกว่าเป็นแอปศาสนาจ๋า (❓ คุณ ok กับการ rebrand ไหม)
- ✅ **Mood of the Day** — ถามอารมณ์ → เสิร์ฟ Hadith ตามอารมณ์ (คุณบอก "ตามอารมณ์ก็ดีนะ")
- 💡 Streak, daily micro-mission, weekly niyyah, widgets, Zen/Lo-fi mode, reflection poll, year in review

### 4.4 ส่วนตัว
- ✅ **Bookmark Hadith** ใส่หมวด/โฟลเดอร์ + ใส่โน้ตได้
- ✅ **Bookmark คำศัพท์ (Vocab Vault)** ใส่หมวดได้
- ✅ **คำสั่งเสียง** เช่น "เก็บคำนี้ในคลังคำศัพท์"
- 💡 Reflection journal, AI เช็กการออกเสียง

### 4.5 Crowdsourcing แปล
- ✅ user ส่งคำแปลได้ → 💡 upvote/downvote → scholar verify → badge Verified สีเขียว

### 4.6 E-book Library (สไตล์ Plex มีปก)
- ✅ อยู่**ในแอปเดียวกัน** (Gemini แนะ hybrid: เริ่มเป็นแท็บ Library เล็กๆ แจกฟรีก่อน แล้วค่อยแยก marketplace ถ้าโต) ❓ คุณยังไม่ได้ฟันธงรวม/แยก
- ✅ รับ PDF/EPUB → แสดง**ต้นฉบับ + คำแปล** แบบ **หน้าต่อหน้า (ซ้าย-ขวา เหมือนตัฟซีร)** และ/หรือ **บรรทัดต่อบรรทัด** → ✅ ให้ผู้ใช้เลือกสลับได้
- ✅ กดค้างคำศัพท์แปลเหมือน Kindle
- 💡 รับเฉพาะ EPUB/text ใน phase แรก (PDF ต้อง OCR ก่อน)
- ✅ **คุณรู้จักเครือข่ายผู้รู้ในไทย** → เริ่ม invite-only ไทยก่อน · ต่างประเทศผ่านองค์กรท้องถิ่น · tiered publishing (scholar vs general author)
- ✅ สำนักพิมพ์ไทยที่ไม่ทำ e-book → เจาะด้วย out-of-print, done-for-you, revenue share 70/30, ปุ่มซื้อเล่มจริง
- ✅ **ระบบป้องกัน copy สำคัญมาก** — แต่ ✅ **แคปจอต้องทำได้** และ ✅ **ต้องมีปุ่มแชร์** (quote image + deep link) · ป้องกันที่ backend (chunk + encrypt, ห้ามส่งไฟล์เต็ม) + watermark
- ✅ **อ่าน e-book ผ่านแอปเท่านั้น** ปิดบน web (web = หน้าร้าน/SEO/ตะกร้า → ซื้อเสร็จเปิดในแอป เลี่ยง 30% store fee)

### 4.7 รายได้
- ✅ ฟรีมี ads / จ่ายหรือ donate แล้วไม่มี ads
- ✅ **ads ต้องเลือกไม่เอาบางประเภทได้** → AdMob blocking controls (gambling, 18+, dating ฯลฯ) หรือ Muslim Ad Network
- 💡 Freemium, in-app cosmetics, sponsor ตรง, ซอดาเกาะห์ญารียะห์ · Phase 1 ฟรีทั้งหมด + donate ก่อน

---

## 5. Platform & Stack

**โจทย์ของคุณ (✅):** เขียนครั้งเดียว ได้ native · **app เป็นหลัก** · web app รองลงมา (ปิดบางฟีเจอร์เช่น e-book) · อยาก .dmg/.pkg/.exe/.msi หรือขึ้น Store · และ ✅ **เกณฑ์ตัดสิน: AI เขียนง่าย ประหยัด token กินเนื้อที่น้อย**

**Gemini ฟันธง (💡 คุณยังลังเล — ❓ ยังไม่ได้ตัดสินใจ):**

| ส่วน | เลือก |
|---|---|
| Mobile iOS/Android | **Expo (React Native) + NativeWind** |
| Web/SEO/Storefront | **Astro** (หรือ Next.js) |
| Desktop Windows | Tauri ห่อ web reader → Microsoft Store |
| Desktop Mac | แอป iPad จาก Expo รันบน Apple Silicon → Mac App Store |
| Backend | **Supabase** (Postgres + pgvector + auth) |
| Edge/cache/ไฟล์ e-book | Cloudflare Workers / R2 |
| Monorepo | Bun หรือ pnpm |

เหตุผลที่ไม่เอา Flutter: AI เขียน Dart แม่นน้อยกว่า, widget tree กิน token มากกว่า ~30-45%, build folder บวม, Flutter Web ทำ SEO ไม่ดี · จุดที่ Flutter ชนะคือ DRM (วาดบน canvas ตั้งแต่เกิด) และ animation

**ความเห็นของผม:** เห็นด้วยกับสาย TypeScript ถ้าคุณจะให้ AI เขียนเป็นหลัก (ตรงกับ stack ที่คุณใช้อยู่ใน TidRank/MUTEC อยู่แล้ว: Astro + Bun) — แต่จะคุยรายละเอียดตอนคุณพร้อม ยังไม่ fix ตอนนี้

---

## 6. หลักการที่ต้องไม่ลืม (จากที่คุณย้ำ)

1. Hadith ทุกบท**ต้องมีเลขกำกับ + สถานะ + แหล่ง** ค้นหาได้ และค้นหาแบบแปลได้
2. **เน้นเสมอว่าให้ศึกษาจากอาหรับเป็นหลัก** — คำแปล/sub/AI ทุกอย่างมีดอกจัน
3. ใช้ภาษาที่**อ่านง่าย** ในการอธิบาย feature (คุณแก้ Gemini เรื่องนี้) แต่คงชื่อ feature ภาษาอังกฤษไว้
4. Local language translation ต้องอยู่**ต้นๆ** ของ feature list
5. แคปจอได้ แชร์ได้ — ป้องกันที่การดูดไฟล์ ไม่ใช่กั้นผู้ใช้

---

## 7. ❓ คำถามที่ยังค้าง (รอคุณเสริม)

1. **Stack** — จะเอา Expo + Astro + Supabase ตาม Gemini ไหม หรือยังลังเล Flutter
2. **MVP phase 1 มีอะไรบ้าง** — feature เยอะมาก ต้องตัดให้เหลือชุดแรก (ผมเดา: อ่าน + IG mode + ค้นหา + bookmark + motto + แจ้งเตือน) ❓
3. **E-book** รวมในแอปหลักตั้งแต่แรก หรือเริ่มแท็บเล็กแจกฟรี
4. "5 เวลาหลังละหมาด" จะเรียกตรงๆ หรือ rebrand เป็น Mindful Moments
5. Tagline / ชื่อบน Store ตัวสุดท้าย
6. YouTube: whitelist ช่องไว้ก่อน หรือให้ search อิสระ
7. มี **RAGDATA** หรือไฟล์อ้างอิงอื่นไหม (หนังสือแปลไทยที่จะนำเข้า, รายชื่อผู้รู้, ตัวอย่าง Hadith dataset)
8. มีสิ่งที่ Gemini เสนอแล้วคุณ**ไม่เอา**ไหม (ผมใส่ 💡 ไว้ทั้งหมด ยังไม่ได้ตัดอะไรทิ้ง)
