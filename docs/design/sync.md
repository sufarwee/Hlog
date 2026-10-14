# sync — ข้อมูลผู้ใช้ข้ามเครื่อง (offline-first)

> สถานะ: ✅ API สร้างและทดสอบแล้ว (`bun scripts/e2e-api.ts` 26 ข้อ) · ฝั่งแอป (client) ยังไม่ทำ · โค้ดกติกากลาง: `packages/core/src/sync.ts` · API: `apps/api/src/me.ts`

## 1. หลักการ
- แอปเขียน SQLite ในเครื่องก่อนเสมอ → ใช้ได้ไม่ต้อง login/ไม่ต้องมีเน็ต · login แล้วค่อย sync ขึ้น D1
- **last-write-wins ต่อแถว** ด้วย `updatedAt` (เวลาฝั่งแอป) · เสมอกัน = ฝั่งที่ส่งเข้ามาชนะ (ส่งซ้ำได้ ผลเหมือนเดิม)
- **cursor ใช้เวลา server** (`syncedAt`) ไม่เชื่อนาฬิกาเครื่องผู้ใช้ — ถ้านาฬิกาเดินช้า ข้อมูลจะไม่ตกหล่น · `updatedAt` ที่เดินเร็วเกิน 60 วินาทีถูก clamp
- ลบ = soft delete (`deletedAt`) เพื่อให้เครื่องอื่นรู้ · ล้างจริงภายหลัง (เฟส 2: cron ลบ tombstone เก่ากว่า 90 วัน)
- **id deterministic** (ไม่ต้องพึ่ง unique index): bookmark `h<hadithId>` · vault `v<vocabId>` · slot `s<1-5>` · progress `<game>:<level>` · folder = uuid · API ปฏิเสธ id ที่ไม่ตรงกฎ (`bad_id`) → สองเครื่องกด bookmark บทเดียวกันได้แถวเดียวเสมอ

## 2. Protocol
`POST /me/sync`
```
→ { since: <cursor ครั้งก่อน, 0 = ครั้งแรก>,
    changes: { folders[], bookmarks[], vault[], slots[], progress[], events[] } }   // รวม ≤ 100 แถว, events ≤ 200
← { cursor, more, changes: {…แถวที่เปลี่ยนบน server หลัง since…}, rejected: [{table,id,reason}] }
```
ลูป client: `do { res = sync(cursor, outbox); apply(res.changes); cursor = res.cursor; outbox = [] } while (res.more)`
- แถวใหญ่เกิน 100 แถว → client แบ่งส่งหลายรอบ · `more=true` → เรียกซ้ำด้วย `cursor` ใหม่ (หน้าละ 200 แถว/ตาราง)
- ไม่ส่งแถวที่เพิ่ง push กลับ (ไม่ echo) · events push อย่างเดียว ไม่ pull
- `rejected` ไม่ทำให้ทั้งคำขอล้ม (แถวเสียไม่ขวางแถวอื่น) — client log แล้วทิ้งแถวนั้น
- ข้อจำกัด D1 ฟรี: ≤100 พารามิเตอร์/คำสั่ง (`chunkByParams`) และ ≤50 คำสั่ง/คำขอ → คำขอเต็มสุดใช้ราว 25 คำสั่ง

## 3. จังหวะ sync (client — ยังไม่ทำ)
เปิดแอป · ปิดแอป/ไปพื้นหลัง · หลังทำ action ที่มีค่า (debounce 30 วินาที) · login สำเร็จ (ดึงทั้งหมดด้วย since=0 แล้ว merge ข้อมูล guest ขึ้น) · ไม่ sync เมื่อไม่ login
- merge ข้อมูล guest ตอน login ครั้งแรก: ส่ง outbox ทั้งหมดขึ้น (since=0) — LWW จัดการชนให้เอง ไม่ถามผู้ใช้

## 4. Endpoints อื่น
| | |
|---|---|
| `GET /me/profile` | สร้างให้อัตโนมัติถ้ายังไม่มี (ค่าเริ่มต้น th/random/system) |
| `PUT /me/profile` | ส่ง `updatedAt` · LWW · ตรวจค่า (openMode, lat/lng ฯลฯ) |
| `DELETE /me` | body `{"confirm":"DELETE"}` → ลบ user + ข้อมูลทั้งหมด (App Store/Play บังคับ) |

## 5. ความปลอดภัย
- ทุก route ใต้ `/me` ต้องมี session (401 ถ้าไม่มี) · PK = (user_id, id) → ผู้ใช้คนอื่นเขียนทับแถวของเราไม่ได้ แม้ส่ง id ซ้ำ (ทดสอบแล้ว)
- ตรวจทุกฟิลด์ด้วย zod · จำกัดขนาด note 2,000 ตัวอักษร · meta ของ event ตัดที่ 2,000
- ยังไม่มี rate limit ต่อผู้ใช้ → เพิ่มที่ Cloudflare WAF ก่อนเปิดจริง (TODO)

## 6. ที่ยังไม่ทำ
- ฝั่งแอป: ตาราง local + outbox + ตัวรัน sync (ทำพร้อมแอป)
- ล้าง tombstone เก่า · rate limit · metric จำนวน sync/วัน (เฝ้าดูโควตา free tier)
