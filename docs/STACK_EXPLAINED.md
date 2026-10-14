# STACK_EXPLAINED — อธิบาย stack แบบมือใหม่ (เทียบกับ WordPress/MySQL)

> สำหรับเจ้าของโปรเจกต์ที่คุ้นกับ WordPress + MySQL/MariaDB · อัปเดต 2026-10-14 (Cloudflare ล้วน D-014)
> ถ้าเปลี่ยน stack ให้แก้ `ARCHITECTURE.md` ก่อน แล้วค่อยมาแก้ไฟล์นี้

## 1. ภาพรวม: WordPress vs Hlog

**WordPress** = ทุกอย่างอยู่ก้อนเดียวบน shared host: PHP (logic) + MySQL (ข้อมูล) + wp-content/uploads (ไฟล์) + theme (หน้าเว็บ)

**Hlog** = แยกเป็นชิ้น แต่**ทุกชิ้นอยู่ใน Cloudflare account เดียว** (1 บัญชี 1 dashboard 1 บิล $0) ยกเว้นตัวแอปมือถือที่อยู่บน store

| หน้าที่ | ใน WordPress คือ | ใน Hlog คือ | ไปอยู่ที่ |
|---|---|---|---|
| ตัวแอปมือถือ | (ไม่มี) | **Expo** | App Store / Play Store |
| หน้าเว็บ | theme + PHP render | **Astro** → ไฟล์ HTML สำเร็จรูป | Cloudflare **Pages** |
| logic หลังบ้าน / API | PHP ใน plugin | **Hono** | Cloudflare **Workers** |
| ฐานข้อมูลผู้ใช้ | MySQL / MariaDB | **D1** (SQLite) | Cloudflare |
| ฐานข้อมูลหะดีษ | MySQL | **ไฟล์ SQLite** ฝังในแอป (ไม่มีบน server) | ในเครื่องผู้ใช้ + R2 |
| ระบบสมาชิก | wp_users | **Better Auth** | รันใน Workers เก็บใน D1 |
| ไฟล์ | wp-content/uploads | **R2** | Cloudflare |
| ภาษา / ตัวรัน | PHP | **TypeScript / Bun** | — |
| คุยกับ DB | `$wpdb` + SQL string | **Drizzle** | — |

## 2. แต่ละชิ้นคืออะไร

### Expo (React Native) — โรงงานผลิตแอปมือถือ
- โค้ดชุดเดียว TypeScript + React → แอป iOS และ Android **แท้ๆ**
- **NativeWind** = เขียน style แบบ Tailwind ในแอป
- **expo-sqlite** = ฐานข้อมูลในเครื่องผู้ใช้ — หะดีษทั้งหมดอยู่ในนี้ แอปทำงาน**ไม่ต้องมีเน็ต**
- **EAS** = บริการ build ไฟล์แอปบน cloud (free tier จำกัดจำนวน build/เดือน)

### Astro — ตัวสร้างหน้าเว็บ
- เหมือน theme WordPress แต่ผลลัพธ์คือ**ไฟล์ HTML สำเร็จรูป**ทุกหน้า (หะดีษ 34,000 บท = 34,000 ไฟล์) → ไม่ต้องมี server ตอนคนเข้า → เร็ว SEO ดี ฟรี
- คุณใช้อยู่แล้วใน TidRank/MUTEC

### Hono — PHP ของเรา แต่เล็กมาก
- framework เขียน API: รับ request → ทำ → ตอบ JSON
- งานของมันในเฟส 1: login, รับ-ส่งข้อมูลผู้ใช้ (bookmark, คำศัพท์, เวลาแจ้งเตือน), บอกว่า bundle หะดีษเวอร์ชันล่าสุดอยู่ไหน
- เฟส 2-3: ค้นหาด้วย AI, YouTube, ส่งหน้า e-book ทีละหน้า

### Cloudflare Workers — ที่รัน Hono
- ไม่ใช่ "เครื่อง server" ที่เราเช่า แต่เป็นฟังก์ชันเล็กๆ ที่ Cloudflare รันให้ตอนมี request บนเครื่องของเขาทั่วโลก (มี node ในไทย/สิงคโปร์)
- ไม่ต้องดูแล OS, ไม่ต้อง update, ไม่ต้องเปิดเครื่องทิ้งไว้
- **ฟรี 100,000 request/วัน** · จ่าย $5/เดือน ได้ 10 ล้าน/เดือน + D1 + Vectorize รวม

### D1 — MySQL ของเรา (แต่เป็น SQLite)
- ฐานข้อมูลของ Cloudflare ข้างในคือ **SQLite** (ไฟล์ DB ตัวเดียวกับที่อยู่ในแอป) → ทั้งระบบมี DB engine เดียว เข้าใจง่าย
- มี dashboard ดูตาราง/รัน query ได้เหมือน phpMyAdmin แบบย่อ
- **ฟรี 5 GB, อ่าน 5 ล้านแถว/วัน, เขียน 100,000 แถว/วัน** → ข้อมูลผู้ใช้เฟส 1 ใช้ไม่ถึง 100 MB
- ต่างจาก MySQL: ไม่มี "กฎ user เห็นแค่แถวตัวเอง" ในตัว DB → ทุกการอ่าน/เขียนต้องผ่าน Hono ที่เช็ค login ก่อน (เหมือน WordPress ที่ทุกอย่างผ่าน PHP อยู่แล้ว)
- ส่งออกเป็นไฟล์ .sql ได้ → ย้ายไป VPS ง่าย

### Better Auth — ระบบสมาชิก
- library ภาษา TS รันอยู่ใน Hono เก็บผู้ใช้ใน D1 · รองรับ email, Google, Apple sign-in · มี plugin สำหรับ Expo
- เทียบ: เหมือน wp_users + wp-login.php แต่เราเป็นเจ้าของทั้งหมด ย้ายไปไหนก็ได้
- **เฟส 1 ใช้แอปโดยไม่ login ได้** (ข้อมูลอยู่ในเครื่อง) · login ไว้ sync ข้ามเครื่อง

### R2 — ฮาร์ดดิสก์บน cloud
- เหมือน `wp-content/uploads` แต่เป็นบริการต่างหาก = **ที่เก็บไฟล์** (ไฟล์ SQLite หะดีษ, รูป puzzle, เสียง, e-book)
- ใช้ API เดียวกับ **Amazon S3** (มาตรฐานวงการ) → ย้ายไป MinIO บน VPS หรือที่อื่นได้
- **ฟรี 10 GB และไม่คิดค่า bandwidth ขาออกเลย** — ผู้ใช้ 10,000 คนโหลด bundle 50 MB = 500 GB = ฟรี (S3 หรือ VPS ทั่วไปคิดเงิน) นี่คือเหตุผลใหญ่ที่สุดที่ Cloudflare ถูกกว่าทุกเจ้าสำหรับแอปแบบนี้

### Workers AI / Vectorize — AI ในที่เดียวกัน
- **Workers AI** = เรียก model (สร้างรูป, แปลง text เป็น embedding) ฟรี 10,000 neurons/วัน → ใช้สร้างรูป puzzle เฟส 1, embedding เฟส 2
- **Vectorize** = DB สำหรับค้นหาด้วยความหมาย (เฟส 2 "พิมพ์ไทย เจอหะดีษอาหรับ") รวมใน $5

### Drizzle — วิธีคุยกับ DB
- แทน SQL string: เขียน TS ที่ตรวจชื่อตาราง/คอลัมน์ให้ตอนเขียนโค้ด
- schema เดียวใช้ได้ทั้ง SQLite (แอป, D1) และ Postgres (ถ้าย้าย VPS แล้วอยากใช้)
- จัดการ migration ให้

### Bun — Node.js ที่เร็วกว่า + npm ในตัว
- รัน TypeScript ตรงๆ · `bun install` แทน `npm install` · `bun run dev`

### Monorepo — ทุกอย่าง repo เดียว
```
apps/mobile  apps/web  apps/api      ← 3 แอป
packages/db  packages/core           ← โค้ดใช้ร่วม
scripts/     data/master.sqlite      ← เครื่องมือสร้างข้อมูลหะดีษ (รันในเครื่อง)
```
แก้ schema ที่เดียว ทุกแอปรู้ · AI แก้ที่เดียว ประหยัด token

## 3. ฟรีได้แค่ไหน (ทั้งหมดใน Cloudflare)

| | ฟรี | พอสำหรับ |
|---|---|---|
| Workers | 100k req/วัน | ผู้ใช้ ~5,000 คน/วัน (แอป sync เป็น batch ไม่ยิงบ่อย) |
| Pages | ไม่จำกัด bandwidth, 500 deploy/เดือน | ไม่มีเพดานจริง |
| D1 | 5 GB, 5M อ่าน/วัน, 100k เขียน/วัน | ผู้ใช้หลักหมื่น |
| R2 | 10 GB, 10M อ่าน/เดือน, ขาออกฟรี | bundle + รูป + เสียง ถึงเฟส 2 |
| Workers AI | 10k neurons/วัน | สร้างรูป puzzle / embedding ทดลอง |

**ตัวแรกที่จะชนเพดาน:** Workers 100k req/วัน หรือ D1 100k เขียน/วัน → จ่าย **$5/เดือน** ได้ทั้งคู่เพิ่มเป็น 10M req + 50M เขียน
**สรุป:** เฟส 1 ถึงผู้ใช้หลักพันคน/วัน **ฟรี 100%** ยกเว้น Apple $99/ปี + Google $25 + โดเมน · scale ถึงหลักหมื่น = $5/เดือน

## 4. ทำไมไม่ Supabase / Vercel / VPS ตั้งแต่แรก

| | Cloudflare ล้วน | + Supabase | Vercel | VPS |
|---|---|---|---|---|
| จำนวนระบบที่ดูแล | **1** | 2 | 2-3 (ต้องหา DB+ไฟล์ที่อื่น) | 1 แต่ดูแลเอง |
| ฟรี | ใจกว้าง ไม่มีเงื่อนไข | Supabase หลับถ้าไม่ใช้ 7 วัน | 100 GB bandwidth | ไม่ฟรี $5-10 |
| dev ในเครื่อง | `wrangler dev` ตัวเดียว offline ได้ | ต้องต่อ cloud หรือ Docker | — | Docker |
| scale $ | $5 → จ่ายตามใช้ | $5 + $25 | แพงเมื่อ bandwidth เยอะ | เพิ่มเครื่อง + เวลา |
| ย้ายออก | ง่าย (D-010) | ง่าย | ปานกลาง | — |

**Supabase ข้อดีเดียวที่เสียไป:** login สำเร็จรูป + RLS → แทนด้วย Better Auth (AI เขียนได้) + เช็ค user_id ใน Hono

## 5. Docker ใช้ไหม?

**เฟส 1: ไม่ใช้** — ไม่มี server ให้ติดตั้งอะไร · dev ในเครื่อง: `wrangler dev` (จำลอง Workers + D1 + R2 ในเครื่อง offline ได้), `astro dev`, Expo Go บนมือถือ · ทั้งหมดรันด้วย Bun ไม่ต้องลงอะไรเพิ่ม

**ตอนย้าย VPS: ใช้** — Docker Compose ไฟล์เดียว: Hono (Bun) + SQLite/Postgres + MinIO + nginx · จะเขียนให้ตอนถึงเฟสนั้น

## 6. ภาพรวม flow เวลาผู้ใช้ใช้แอป

1. ติดตั้งแอป → หะดีษ Bukhari มีในเครื่องแล้ว ใช้ได้ทันที
2. เบื้องหลัง: อ่าน `latest.json` จาก R2 → โหลด bundle 6 เล่ม มาเก็บในเครื่อง
3. อ่าน / quiz / puzzle / flashcard / แจ้งเตือน → **ทั้งหมดในเครื่อง ไม่ใช้เน็ต**
4. bookmark / เก็บคำศัพท์ → เขียนในเครื่องทันที · ถ้า login → sync ขึ้น D1 ผ่าน Hono เป็น batch
5. มีคำแปลไทยใหม่ → เราสร้าง bundle ใหม่ขึ้น R2 → แอปเช็คตอนเปิด → โหลดเฉพาะส่วนที่เปลี่ยน
6. แชร์ลิงก์ `hlog.app/h/bukhari/1` → Astro page บน Pages → Google index + ปุ่มเปิดในแอป
