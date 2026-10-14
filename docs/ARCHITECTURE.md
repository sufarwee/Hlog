# ARCHITECTURE — สถาปัตยกรรม Hlog (Cloudflare ล้วน)

> สถานะ: ✅ confirm แล้ว (D-003, D-010, D-011, D-014) · อัปเดต 2026-10-14
> **กฎ portability (D-010):** ทุกชิ้นต้องย้ายไป VPS ได้ — DB ผ่าน Drizzle, ไฟล์ผ่าน S3 API, Hono รันบน Bun ได้, ของเฉพาะ Cloudflare ห่อไว้ใน `platform/`

## 1. ภาพรวม — ทุกอย่างอยู่ Cloudflare account เดียว

```
┌─────────────────────┐   ┌─────────────────────┐   ┌────────────────────┐
│  apps/mobile        │   │  apps/web           │   │  (เฟส 4) desktop   │
│  Expo + NativeWind  │   │  Astro (SSG)        │   │  Tauri ห่อ web     │
│  iOS / Android      │   │  Cloudflare Pages   │   │  Microsoft Store   │
│  (+Mac ผ่าน iPad)   │   │  หน้า Hadith ทุกบท  │   │                    │
│  ┌───────────────┐  │   │  + landing + ร้าน   │   └─────────┬──────────┘
│  │ SQLite local  │  │   └──────────┬──────────┘             │
│  │ public data   │  │              │  Hono RPC (typed)      │
│  │ + user cache  │  │              ▼                        ▼
│  └───────────────┘  │   ┌─────────────────────────────────────────────┐
│          │          │   │  apps/api — Hono บน Cloudflare Workers      │
│          └──────────┼──▶│  /auth/*  (Better Auth)                     │
│                     │   │  /me/*    (bookmarks, vault, slots, events) │
└─────────────────────┘   │  /bundle  /delta  /quote  /h/:ref           │
                          │  cron: nightly jobs                         │
                          │  เฟส 2+: /search /yt /ebook/*               │
                          └────┬──────────┬──────────┬──────────┬───────┘
                               ▼          ▼          ▼          ▼
                          ┌────────┐ ┌────────┐ ┌──────────┐ ┌──────────┐
                          │  D1    │ │  R2    │ │Vectorize │ │Workers AI│
                          │ผู้ใช้  │ │ไฟล์    │ │ (เฟส 2)  │ │รูป/embed │
                          │(SQLite)│ │bundle  │ │          │ │(เฟส 1-2) │
                          └────────┘ │รูป เสียง│ └──────────┘ └──────────┘
                                     └────────┘
   scripts/ (รันในเครื่อง): import → master.sqlite → bundle+delta → R2
```

## 2. กฎการแบ่งงาน (สำคัญที่สุด)

| ประเภทข้อมูล | อยู่ที่ไหน | ใครอ่าน/เขียน |
|---|---|---|
| **สาธารณะ** — hadiths, translations, topics, moods, vocab, puzzles | **`data/master.sqlite`** ในเครื่องผู้พัฒนา (source of truth, สร้างจาก scripts) → build เป็น bundle + delta → **R2** → ฝัง/โหลดในแอป | แอปอ่านจาก SQLite ในเครื่อง · เว็บอ่านตอน build (SSG) · **server ไม่มี DB สาธารณะเลย** |
| **ของผู้ใช้** — profiles, bookmarks, vault, notify_slots, user_events, game_progress | **D1** | แอปเขียนลง SQLite local ก่อน → batch sync ผ่าน Hono `/me/*` (ไม่มี RLS จึงต้องผ่าน API เสมอ) |
| **ต้องมี secret / ต้องป้องกัน** — auth, quote image, YouTube, embedding, e-book chunk | Hono บน Workers | ผ่าน Hono RPC เท่านั้น |

→ ใช้แอปโดยไม่ login ได้เต็มรูปแบบ (ข้อมูลอยู่ในเครื่อง) · login = เปิด sync ข้ามเครื่อง
→ เฟส 1 แอปยิง API น้อยมาก (sync เป็น batch วันละไม่กี่ครั้ง + เช็ค delta ตอนเปิด) → ฟรี tier พอ

## 3. Monorepo (Bun workspaces)

```
hlog/
├── apps/
│   ├── mobile/        Expo, expo-router, NativeWind, expo-sqlite, expo-notifications, @better-auth/expo
│   ├── web/           Astro SSG, Tailwind, @astrojs/cloudflare (อ่าน data/master.sqlite ตอน build)
│   └── api/           Hono, Drizzle (D1), Better Auth, wrangler · src/platform/ ห่อ D1/R2/cron
├── packages/
│   ├── db/            Drizzle schema: public (SQLite bundle) + user (D1) + shared types
│   ├── core/          logic ไม่ผูก UI: motto, mood→hadith, quiz gen, SRS, prayer times, ref parser, puzzle shuffle
│   └── ebook/         เฟส 3
├── scripts/           import-hadith, split-sanad, tag-topics, build-bundle, build-delta, gen-puzzle-images, upload-r2
├── data/              master.sqlite (gitignore) + seed YAML (topics, moods — commit)
├── docs/  RAGDATA/
└── package.json       bun workspaces
```

## 4. ทำไมเลือกแต่ละตัว (ย่อจาก D-003, D-014)
- **Expo** — native จริง, push/widgets/FLAG_SECURE ได้
- **Astro SSG** — หน้าหะดีษ 34,000 หน้าเป็น HTML สำเร็จรูป ฟรี เร็ว SEO ดี
- **Hono** — เล็ก, TS, รันบน Workers/Bun, RPC ให้ type ร่วมทุก app
- **D1** — SQLite บน Cloudflare, รวมใน Workers, ฟรี 5 GB, engine เดียวกับในแอป (ลดความซับซ้อน)
- **Better Auth** — auth library ใน TS รันบน Hono+D1 ได้, มี Expo plugin, Google/Apple sign-in
- **R2** — egress ฟรี = ค่าใช้จ่ายก้อนใหญ่สุดของแอปไฟล์ใหญ่หายไป
- **Drizzle** — schema เป็น TS ใช้ได้ทั้ง SQLite (แอป, D1) และ Postgres (ถ้าย้าย)
- **ไม่ใช้ Supabase** — ลด 1 ระบบ, ไม่มีเงื่อนไขหลับ, dev ในเครื่องครบด้วย `wrangler dev` ตัวเดียว

## 5. Flow สำคัญ

### 5.1 Bundle ข้อมูลสาธารณะ (ไม่มี DB บน server)
1. `scripts/import-hadith` (จากแหล่งที่อนุมัติใน `SOURCES.md`) → `data/master.sqlite`
2. `scripts/build-bundle` → `hlog-core-vN.sqlite.gz` (Bukhari, ฝังในแอป) + `hlog-full-vN.sqlite.gz` (6 เล่ม) → R2 `bundles/`
3. `scripts/build-delta` → `deltas/vM-to-vN.json` → R2 · เขียน `bundles/latest.json {version, core_url, full_url, sha256, size}`
4. แอป: เปิดครั้งแรกใช้ core ที่ฝังมา → โหลด full เบื้องหลัง → ทุกครั้งที่เปิดเช็ค `latest.json` → โหลด delta
5. Hono `/bundle/latest` = อ่าน `latest.json` จาก R2 (หรือแอปอ่านจาก R2 public URL ตรงก็ได้)
6. เว็บ Astro: `bun run build` อ่าน `data/master.sqlite` → generate หน้า → Pages

### 5.2 ข้อมูลผู้ใช้ (offline-first)
1. ทุก action เขียนลง SQLite local ตาราง user_* + `outbox`
2. ตอนมี network และ login แล้ว: `POST /me/sync {since, changes[]}` → Hono เขียน D1 (ตรวจ owner จาก session) → ตอบ changes ฝั่ง server ที่ใหม่กว่า
3. ชน: last-write-wins ต่อแถวด้วย `updatedAt` (SRS ก็เช่นกัน — การทบทวนล่าสุดชนะ) · รายละเอียด `design/sync.md`
4. เขียน D1 เป็น batch เสมอ (free tier 100k write/วัน)

### 5.3 เปิดแอป → แนะนำ Hadith
ดู `design/recommendation.md` — ทำในเครื่องทั้งหมด

### 5.4 แจ้งเตือน
local notification · เวลาละหมาดคำนวณในเครื่อง (adhan) · ไม่มี push server เฟส 1 — ดู `design/notifications.md`

### 5.5 Deep link
`hlog://h/{collection}/{no}` ↔ `https://hlog.app/h/{collection}/{no}` (Astro page + smart banner) · `hlog://v/{id}`, `hlog://p/{id}`, `hlog://open?slot=N`

## 6. Environments
| | dev (ในเครื่อง) | prod |
|---|---|---|
| API + D1 + R2 | `wrangler dev` (D1/R2 จำลองในเครื่อง, offline ได้) | Workers |
| Web | `astro dev` | Pages (deploy จาก git) |
| Mobile | Expo Go / dev client → ชี้ API ไป `localhost` | EAS build → TestFlight / Play |
| ข้อมูลสาธารณะ | `data/master.sqlite` | R2 bundles |

## 7. ค่าใช้จ่าย
| ผู้ใช้/วัน | ค่าใช้จ่าย/เดือน |
|---|---|
| 0 – ~5,000 | **$0** (Workers 100k req/วัน, D1 5 GB, R2 10 GB egress ฟรี, Pages ไม่จำกัด) |
| ~5,000 – 50,000 | **$5** Workers Paid (10M req + D1 + Vectorize + cron รวม) + R2 ไม่กี่ $ |
| 50,000+ | ~$15-30 จ่ายตามใช้ ($0.30/ล้าน req, R2 $0.015/GB) |
| คงที่ | Apple $99/ปี, Google $25 ครั้งเดียว, โดเมน |

## 7.1 ทางย้ายไป VPS (เมื่อต้องการ)
| ชิ้น | ตอนนี้ | VPS |
|---|---|---|
| Hono | Workers | `bun run` (adapter เปลี่ยนที่ entry เดียว) |
| Astro | Pages | `@astrojs/node` หรือ static ไฟล์บน nginx |
| D1 | — | export เป็น .sql → SQLite ไฟล์บน VPS (bun:sqlite) หรือ Postgres ผ่าน Drizzle |
| R2 | — | MinIO (S3 API เดียวกัน) |
| Better Auth | — | ตัวเดิม ไม่ต้องเปลี่ยน |
| Cron | Workers Cron | crontab |
ประมาณงาน 1 วัน · Docker Compose ไฟล์เดียว (เขียนตอนถึงเฟสนั้น)

## 8. ข้อจำกัดที่รู้แล้ว
- Workers 10ms CPU (free) / 30s (paid) — quote image ทำฝั่งแอป (view-shot) · งานหนักใช้ Workers AI หรือ Queue
- D1 ไม่มี RLS → ทุก query ใน `/me/*` ต้อง filter `user_id = session.user.id` เสมอ (ใส่ใน helper กลาง ห้ามเขียน query ตรง)
- D1 single-region (ค่า latency เอเชีย ~100-200ms) — ไม่กระทบเพราะ sync เป็น batch เบื้องหลัง
- ต้นฉบับ Hadith ไม่มีทางถูกแก้จาก client (ไม่มี write path)
- คำแปล status ≠ verified ต้องแสดง disclaimer เสมอ — บังคับที่ component
