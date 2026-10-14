# recommendation — Motto ประจำวัน + เปิดแอป (สุ่ม / ถามอารมณ์)

> สถานะ: 🔨 ทำแล้ว: motto, สุ่ม, ถามอารมณ์แบบรู้เจตนา (D-027) · ยังไม่ทำ: เปิดแอปจากแจ้งเตือน, ปุ่ม "ข้ามวันนี้"
> สถานะเดิม: ⬜ draft · เฟส 1 · อัปเดต 2026-10-14 · decisions: D-008

## 1. ทำอะไร
เลือก Hadith ที่ "เหมาะ" ให้ผู้ใช้ใน 3 สถานการณ์: motto รายวัน, เปิดแอป, กดแจ้งเตือน — ทำงาน offline ด้วยกฎ

## 2. User flow
**เปิดแอป (หน้า Home)**
- `open_mode = random` → แสดงการ์ด Hadith 1 บท + ปุ่ม "อีกบท" / "เปิด IG mode"
- `open_mode = mood` → แถวอารมณ์ 6 emoji: 😫 เครียด · 😠 โกรธ · 😢 เศร้า · 😞 หมดกำลังใจ · 🙏 ขอบคุณ · 😌 สงบ → แตะ → แสดง 2 บท (IG mode source=`mood:<slug>`) · ปุ่ม "ข้ามวันนี้" ใต้แถว
- มาจากแจ้งเตือน (`hlog://open?slot=N`) → flow เดียวกัน แต่ header บอกช่วงเวลา ("ช่วงบ่าย · 2 บท")
- ใต้ส่วนนี้: **Motto วันนี้** (การ์ดเล็ก) + ทางลัด quiz / flashcard / puzzle

**ตั้งค่า** → "เมื่อเปิดแอป: สุ่มหะดีษ / ถามอารมณ์"

## 3. ข้อมูล
- SQLite: `hadiths` (grade ≠ mawdu, is_short), `hadith_topics`, `topics.is_universal`, `moods`, `mood_topics`
- D1 (ผ่าน Hono `/me/*`): `profiles.open_mode`, `daily_motto_seen`, `user_events(open|read)` (ล่าสุด 30 รายการใช้กันซ้ำ)

## 4. Logic (`packages/core/recommend.ts`)
```
pickMotto(date, seenIds)
  pool = hadiths where is_short && grade in (sahih, hasan) && any topic.is_universal
  seed = hash(date)                      // ทุกคนได้บทเดียวกันในวันเดียวกัน (แชร์แล้วตรงกัน)
  return pool[seed % pool.length] ยกเว้นอยู่ใน seenIds → ขยับ index

pickRandom(recentIds, n=1)
  pool เดียวกับ motto แต่ไม่ seed; ตัด recentIds; สุ่ม n

recommendByMood(moodSlug, recentIds, n=2)
  topics = mood_topics[mood] เรียงตาม weight
  for topic in topics: candidates += hadiths in topic (is_short, grade ok, not recent)
  weighted random: weight ของ topic × (1 ถ้ายังไม่เคยอ่าน, 0.3 ถ้าเคย)
  return n บท ต่างหมวดกันถ้าทำได้

slotLabel(slotNo | hour) → 'morning' | 'noon' | 'afternoon' | 'evening' | 'night'
```
Mapping เริ่มต้น (เจ้าของแก้ได้ใน `RAGDATA/topics/moods.yaml`):
| mood | topics (weight) |
|---|---|
| stressed | patience .9, trust-in-god .8, ease-after-hardship .7 |
| angry | anger-control 1, forgiveness .8, gentleness .6 |
| sad | hope .9, comfort .8, patience .6 |
| discouraged | effort .9, hope .8, perseverance .7 |
| grateful | gratitude 1, charity .6, contentment .6 |
| calm | reflection .8, kindness .7, remembrance .6 |

## 5. API
ไม่มีในเฟส 1 (ทั้งหมดในเครื่อง) · quote image: `POST /quote` `{hadith_id, lang}` → PNG (หรือทำฝั่งแอปด้วย react-native-view-shot — เสนอทำฝั่งแอปก่อน ประหยัด Workers CPU)

## 6. UI notes
- emoji ใหญ่ แตะง่ายสำหรับเด็ก/ผู้ใหญ่ · ไม่บังคับเลือก
- การ์ด Hadith บน Home = component เดียวกับ reader แบบย่อ

## 7. Edge cases
- ไม่มีบทในหมวดที่เหลือ → fallback pool universal
- ผู้ใช้ไม่ login → recentIds/seen เก็บ local (AsyncStorage) แล้ว merge ตอน login
- วันเปลี่ยนตอนเปิดค้าง → เช็ค date ตอน foreground

## 8. ยังไม่ตัดสินใจ
- จำนวนอารมณ์ 6 พอไหม · ชื่อไทยของแต่ละอารมณ์

## 9. เฟสถัดไป
- เฟส 2: `recommendByMood` เพิ่ม path vector (embedding ของข้อความอารมณ์ที่ผู้ใช้พิมพ์) โดย signature เดิม
- weekly niyyah = `recommendByTopic(topic, 7 วัน)` ใช้ pool เดียวกัน
- Mood log → year in review ใช้ `user_events(open, meta.mood)` ที่เก็บอยู่แล้ว

## 10. ข้อจำกัดจากความครอบคลุมคำแปล (D-020, SOURCES.md)
- pool ของ motto/สุ่ม/ตามอารมณ์ ต้องกรอง "มีคำแปลภาษาของผู้ใช้" ก่อน ถ้า pool เล็กเกินไป (< 365 บท สำหรับ motto 1 ปีไม่ซ้ำ) → ผสมบทที่ไม่มีคำแปลท้องถิ่น (แสดงอาหรับ+อังกฤษ) แต่ **ห้ามทำให้ผู้ใช้เข้าใจว่าไม่มีคำแปลเพราะแอปเสีย** — แสดง "ยังไม่มีคำแปลภาษาของคุณ"
- ภาษาที่ pool ต่ำกว่า 365 ตอนนี้: ญี่ปุ่น (281), มาเลย์ (147), ลาว (0)
- `pickMotto` ต้องรับ `pool` เป็นพารามิเตอร์ ไม่ผูกกับภาษาใดภาษาหนึ่ง (ทำใน `packages/core` ตอนเขียนจริง)

## 11. ถามอารมณ์แบบฉลาด (D-026, D-027) — ทำแล้ว
อารมณ์ 11 แบบ (ไอคอนปลอดภัย) → ข้อความปลอบใจ → หะดีษ 2 บทตาม "เจตนา" ตามลำดับ (เช่น ท้อ → "ปลอบใจ" แล้ว "ปลุกให้ลุกขึ้นสู้") · ส่งเฉพาะบทที่คนตรวจแล้ว · จำบทที่เพิ่งเห็น · ดู D-027
