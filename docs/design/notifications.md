# notifications — แจ้งเตือน 1-5 ครั้ง/วัน + แนะนำตามเวลาละหมาด

> สถานะ: ✅ ทำแล้ว (D-030): 1-5 เวลา, ปุ่มแนะนำตามเวลาละหมาด, ข้อความตามช่วงเวลา, ทดสอบ 5 วินาที · ยังไม่ทดสอบบนเครื่องจริง · ยังไม่ทำ: แตะแล้วเข้าโหมดอารมณ์/สุ่ม
> สถานะเดิม: ⬜ draft · เฟส 1 · อัปเดต 2026-10-14 · decisions: D-009 (รอ)

## 1. ทำอะไร
ผู้ใช้ตั้งเวลาแจ้งเตือนได้เอง 1-5 ช่วง หรือกดปุ่มให้เติมตามเวลาละหมาด 5 เวลาของตำแหน่งตัวเอง · แจ้งเตือนเป็น local notification ทั้งหมด (ไม่มี push server เฟส 1)

## 2. User flow
**ตั้งค่า → แจ้งเตือน**
1. สวิตช์เปิด/ปิดรวม
2. รายการ slot 1-5: เวลา (time picker) + label + สวิตช์ · ปุ่ม "+ เพิ่มเวลา" (สูงสุด 5)
3. ปุ่ม **"แนะนำตามเวลาละหมาด 5 เวลา"** → ขอ location (ครั้งเดียว) → คำนวณ → เติม 5 slot: ซุบฮิ / ซุฮรี / อัสรี / มัฆริบ / อิชา + 10 นาที (หลังละหมาด) → ผู้ใช้แก้ได้ · ถ้าไม่ให้ location → ใช้ค่าเริ่มต้น 06:00 / 12:30 / 15:30 / 18:30 / 20:30
4. ตัวเลือก "เนื้อหาเมื่อกด": สุ่ม / ถามอารมณ์ (ใช้ `open_mode` เดิมเป็นค่าเริ่ม)
5. ตัวอย่างข้อความแจ้งเตือนแสดงใต้แต่ละ slot

**เมื่อถึงเวลา** → notification title/body ตามช่วงเวลา → แตะ → `hlog://open?slot=N` → Home flow (`recommendation.md`) แสดง 2 บท → บันทึก `user_events(notify_tap)`

## 3. ข้อมูล
- D1 (ผ่าน Hono `/me/*`): `notify_slots`, `profiles.tz/lat/lng`
- Local: schedule ของ expo-notifications (re-schedule ทุกครั้งที่ slots เปลี่ยน หรือเปิดแอป)

## 4. Logic (`packages/core`)
- `prayerTimes({lat, lng, date, method})` → ใช้ lib `adhan` (JS) · method เริ่มต้นตามประเทศ (ไทย/มาเลย์/อินโด = JAKIM/ MWL-ish; ตั้งค่าได้เฟส 2)
- `slotsFromPrayerTimes(times, offsetMin=10)` → 5 slots
- `notifyCopy(slotLabel, lang)` → `{title, body}` สุ่มจากชุดข้อความต่อช่วงเวลา:
  | ช่วง | ตัวอย่าง (th) |
  |---|---|
  | morning | "เริ่มวันใหม่ด้วยหะดีษสั้นๆ 2 บท" |
  | noon | "พักสายตา 1 นาที วันนี้เป็นยังไงบ้าง?" |
  | afternoon | "แบตเตอรี่ใจเหลือเท่าไหร่? มีข้อคิดรออยู่" |
  | evening | "ทิ้งความเหนื่อยของวันนี้ไว้ แล้วมาอ่านกัน" |
  | night | "ก่อนนอน ใจสงบดีไหม?" |
- `scheduleAll(slots)` → ยกเลิกทั้งหมด → ตั้งใหม่แบบ daily repeating ต่อ slot
- เวลาละหมาดเปลี่ยนทุกวัน → ถ้าใช้ปุ่มแนะนำ ตั้ง flag `follow_prayer=true` และ re-compute ตอนเปิดแอปทุกวัน (เฟส 1 ยอมรับว่าถ้าไม่เปิดแอปหลายวัน เวลาจะคลาดไปไม่กี่นาที)

## 5. API
ไม่มี

## 6. UI notes
- ขอ permission แจ้งเตือน**ตอนผู้ใช้กดเปิดสวิตช์** ไม่ใช่ตอนเปิดแอปครั้งแรก
- label slot ใช้ชื่อช่วงเวลา + (ชื่อละหมาดในวงเล็บ) ตาม D-009 ถ้าเจ้าของเลือกแบบนั้น

## 7. Edge cases
- iOS จำกัด scheduled local notifications 64 รายการ — daily repeating 5 รายการ ok
- Android 13+ ต้องขอ POST_NOTIFICATIONS · ต้องมี notification channel
- เปลี่ยน timezone (เดินทาง) → re-schedule ตอน foreground
- ผู้ใช้ไม่ login → slots เก็บ local เท่านั้น

## 8. ยังไม่ตัดสินใจ
- D-009 ชื่อปุ่ม/label
- offset หลังละหมาด 10 นาที ok ไหม

## 9. เฟสถัดไป
- push จาก server (คำแปลใหม่, streak เตือน) → เพิ่ม `push_tokens` table + Expo Push
- widget แสดง motto ใช้ `pickMotto` ตัวเดียวกัน
