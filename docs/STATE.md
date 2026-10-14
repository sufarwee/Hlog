# STATE — สถานะปัจจุบันของ Hlog

> อัปเดตล่าสุด: **2026-10-14** · เฟส: **1 — เริ่มโค้ด** (monorepo + auth API + theme tokens)
> กฎ: ไฟล์นี้ต้องตอบได้เสมอว่า "ตอนนี้มีอะไรใช้ได้ และเปิด/ทดสอบยังไง"

## สรุป 3 บรรทัด
- เอกสารครบ: Concept, Roadmap, Architecture, Data model, Decisions, Glossary + **design docs เฟส 1 ครบ 7 ส่วน** (`design/`)
- Stack **confirm แล้ว** (D-003/010/011/014: Cloudflare ล้วน — Expo + Astro/Pages + Hono/Workers + D1 + R2 + Better Auth, 6 เล่ม, ย้าย VPS ได้) — ยังไม่สร้าง monorepo · เจ้าของจะให้ Opus เขียนโค้ด (ดู HANDOFF ใน `CLAUDE.md`)
- ข้อมูลหะดีษจริงนำเข้าแล้วและต่อเข้าแอปแล้ว (D-021/D-022) · ยังไม่ได้ทดสอบบนมือถือจริง (เครื่องนี้ไม่มี Xcode/emulator — ตรวจผ่าน test 52 ข้อ + ภาพหน้าจอเว็บพรีวิว) · ยังไม่มีภาพ puzzle

## สิ่งที่ใช้ได้แล้ว
| ส่วน | สถานะ | วิธีเปิด/ทดสอบ |
|---|---|---|
| เอกสาร | ✅ โครงครบ | เปิด `docs/` |
| Monorepo (Bun workspaces) | ✅ | `bun install` ที่ root |
| DB schema (Drizzle) | ✅ auth + ข้อมูลผู้ใช้ (7 ตาราง) | `cd packages/db && bunx drizzle-kit generate` · migration อยู่ `packages/db/migrations` |
| Import Hadith dataset | ✅ 6 เล่ม 34,153 บท + HadeethEnc 3,574 บท (10 ภาษา, 81% มีเลข) | ดู `docs/design/data-import.md` §0 · รายงาน `data/import-*.md` |
| SQLite bundle (packs) | ✅ ฝังในแอป 3.5 MB gz (embedded.db 23 MB) · รวม 35.6 MB (full 16.3 + en-sunnah 6.8 โหลดเพิ่มได้) | `bun scripts/build-bundle.ts 1` → `data/bundles/` |
| Git/GitHub | ✅ https://github.com/sufarwee/Hlog (private) · branch main · RAGDATA/ข้อมูลดิบ/ฐานข้อมูล/รหัสลับ ไม่ขึ้น (ดู .gitignore) · ⚠ clone ใหม่ต้องสร้างข้อมูลเอง: scripts pipeline ใน docs/SOURCES.md S-14 | `git push` หลังงานเสร็จทุกรอบ |
| ต่อภาพ/จิ๊กซอว์/จับผิดภาพ/แต้ม (รอบ ค) | ✅ โค้ด + core test · ภาพประวัติศาสตร์ดึงจาก Wikimedia ด้วย `bun scripts/fetch-history-pack.ts` (ช้า จำกัดอัตรา · `--only=key1,key2` ทำบางรายการ) → `bun scripts/build-history-index.ts` → `bun scripts/gen-spotdiff.ts` → `build-history-index` อีกครั้ง · ⚠ ยังไม่ทดสอบลากจิ๊กซอว์ด้วยนิ้วบนมือถือจริง | แท็บทดสอบ → ต่อภาพ / จับผิดภาพ · แท็บฉัน → แต้มของฉัน |
| อ่านตามเล่ม | ✅ เล่ม→เล่มย่อย→หะดีษ (ชื่อเล่มย่อยอังกฤษตามต้นฉบับ ไม่มีชื่อไทย) · `bun scripts/import-book-sections.ts` (ลำดับ: หลัง import-six-books) | แท็บอ่าน → "อ่านตามเล่ม" |
| UI v2 (D-033) | ✅ ทุกหน้า · ภาพตรวจผ่านเว็บ 3 ธีม · ⚠ ยังไม่ได้ดูบนมือถือจริงหลังปรับ | ทดสอบบนมือถือ: `bun scripts/serve-bundles.ts` + API `cd apps/api && bunx wrangler dev --ip 0.0.0.0 --var BETTER_AUTH_URL:http://<IP>:8787 ENV:dev` + `cd apps/mobile && EXPO_PUBLIC_API_URL=http://<IP>:8787 EXPO_PUBLIC_BUNDLE_URL=http://<IP>:8790 npx expo start --lan` (ต้อง `npx expo login` + ล็อกอินใน Expo Go บัญชีเดียวกัน) · ถ่ายภาพทุกหน้า: `bun scripts/shot.ts <outdir> <ชื่อธีม>` |
| ปุ่มดาวน์โหลดข้อมูลเสริม | ✅ โค้ด + core test · ⚠ ยังไม่ทดสอบเครื่องจริง | `bun scripts/serve-bundles.ts` + `EXPO_PUBLIC_BUNDLE_URL=http://<IP>:8790` (design/packs.md) |
| Mobile app | 🔨 onboarding + ธีม + 4 แท็บ + **แท็บอ่านใช้หะดีษจริง** (ประจำวัน / สุ่ม / ตามอารมณ์ → หน้ารายละเอียด) | `cd apps/mobile && bunx expo start` แล้วสแกน QR ด้วย Expo Go · **ต้องรัน `bun scripts/build-bundle.ts 1` ก่อน** (สร้าง assets/data/embedded-v1.db) |
| API (Hono) + Login + `/me/*` | ✅ `/auth/*` `/auth-providers` `/me/profile` `/me/sync` `DELETE /me` (e2e 26 ข้อผ่าน) · ยังไม่มี `/bundle` `/delta` | `cd apps/api && bunx wrangler d1 migrations apply hlog --local && bunx wrangler dev` → http://localhost:8787 |
| Theme tokens 6 ธีม | ✅ | `cd packages/core && bun test` (ตรวจ contrast) |
| Web (Astro) | ⬜ | — |

## ลำดับรัน pipeline ข้อมูลทั้งหมด
```
bun scripts/import-six-books.ts && bun scripts/import-hadeethenc.ts && bun scripts/seed-moods.ts
(cd tools/embed && bun rank-moods.ts)   # โมเดลความหมาย (ครั้งแรกโหลด ~300 MB)
(cd tools/puzzle-art && bun gen.ts)     # วาดภาพ puzzle (ครั้งเดียว)
bun scripts/seed-puzzles.ts && bun scripts/build-bundle.ts 1
```
⚠ import-six-books สร้าง master.sqlite ใหม่ทุกครั้ง → ต้องรันขั้นตอนหลังทั้งหมดซ้ำ

## ข้อมูลอารมณ์ (D-027) — ลำดับรัน
```
bun scripts/seed-moods.ts            # อารมณ์/เจตนา/ข้อความปลอบใจ จาก data/seed/moods.json
(cd tools/embed && bun rank-moods.ts) # โมเดลความหมายจัดอันดับ → mood_picks (ครั้งแรกโหลดโมเดล ~300 MB)
bun scripts/build-bundle.ts 1
```

## วิธีรัน
```
bun install
# ข้อมูล (ครั้งแรก/เมื่อแหล่งอัปเดต — ดู docs/design/data-import.md §0):
bun scripts/import-six-books.ts && bun scripts/import-hadeethenc.ts && bun scripts/seed-moods.ts && bun scripts/build-bundle.ts 1
# แอปบนมือถือ: cd apps/mobile && bunx expo start  → สแกน QR ด้วยแอป Expo Go
# พรีวิวหน้าจอบนเว็บ + ถ่ายภาพ: cd apps/mobile && bunx expo export --platform web --output-dir /tmp/hlog-web; (cd /tmp/hlog-web && python3 -m http.server 8123 &); bun scripts/shot.ts
cd apps/api && bunx wrangler d1 migrations apply hlog --local && bunx wrangler dev   # API :8787
# ทดสอบ API ทั้งชุด (เปิด wrangler เอง, D1 local ใหม่):
bun scripts/e2e-api.ts
# ตรวจว่า provider ไหนเปิดอยู่:
curl localhost:8787/auth-providers
```

## Environment / บัญชีที่ต้องมี
- [ ] Cloudflare account (Workers, Pages, R2) — free tier
- [ ] (ไม่ต้องมี Supabase — ใช้ D1 ใน Cloudflare account เดียวกัน D-014)
- [ ] Expo account (EAS build)
- [ ] Apple Developer ($99/ปี) — ตอนจะขึ้น TestFlight
- [ ] Google Play ($25) — ตอนจะขึ้น store

## รอจากเจ้าของโปรเจกต์
ดู `ACTIVE_TASKS.md` หัวข้อ "Blocked"
