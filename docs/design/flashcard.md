# flashcard — คำศัพท์ + Vocab Vault + SRS

> สถานะ: ✅ ทำแล้วในรูป "บัตรหะดีษ" (D-028) · บัตรคำศัพท์/Vocab Vault รอแหล่งพจนานุกรม
> สถานะเดิม: ⬜ draft · เฟส 1 · อัปเดต 2026-10-14

## 1. ทำอะไร
ผู้ใช้เก็บคำศัพท์อาหรับ/อังกฤษจาก Hadith เข้า "คลังคำศัพท์" แล้วทบทวนด้วย flashcard แบบเว้นระยะ

## 2. User flow
**เก็บคำ**
- จากหน้า Hadith → "คำศัพท์จากบทนี้" → รายการคำ (อาหรับ / คำอ่าน / อังกฤษ / ไทย) → ปุ่ม ⭐ เก็บ → เข้า vault (โฟลเดอร์เริ่มต้น "ทั่วไป") · toast "เก็บแล้ว · ใส่โฟลเดอร์?"
- หน้า Vault: รายการ + โฟลเดอร์ (สร้าง/ย้าย/ลบ) + โน้ตต่อคำ + ค้นหา

**ทบทวน**
- หน้า Flashcard: "วันนี้มี N คำให้ทบทวน" → เริ่ม
- การ์ดหน้า: อาหรับ (ใหญ่) + คำอ่าน · แตะพลิก → อังกฤษ + ไทย + Hadith ตัวอย่าง 1 บท (ลิงก์)
- ปุ่มตอบ 3 ปุ่ม: **ยาก / พอได้ / ง่าย** → SRS อัปเดต
- ถ้า vault ว่าง → แนะนำชุดเริ่มต้น "20 คำที่พบบ่อยในหะดีษ" (seed จาก `vocab` ที่ flag `is_starter`)
- จบรอบ: สรุป + "เก็บคำใหม่จากหะดีษวันนี้?"

## 3. ข้อมูล
- SQLite: `vocab`, `vocab_meanings`, `hadith_vocab`
- D1 (ผ่าน Hono `/me/*`): `vault` (srs_due, srs_interval, srs_ease, srs_reps), `folders(kind=vocab)`, `user_events(vault_add|flashcard_review)`

## 4. Logic (`packages/core/srs.ts`) — SM-2 แบบย่อ
```
review(card, answer: hard|good|easy)
  hard:  reps=0, interval=1 วัน, ease=max(1.3, ease-0.2)
  good:  reps+1, interval = reps==1 ? 1 : reps==2 ? 3 : round(interval*ease)
  easy:  reps+1, interval = round(interval*ease*1.3), ease+=0.15
  due = today + interval
dueToday(vault) → cards where srs_due ≤ today, เรียง due เก่าสุดก่อน, จำกัด 20/รอบ
```
- คำใหม่: interval 0, due วันนี้

## 5. API
ไม่มี

## 6. UI notes
- อาหรับบนการ์ดขนาด ≥ 36, tashkeel ครบ
- animation พลิกการ์ด (reanimated) · haptic ตอนตอบ
- เสียงอ่านคำ (เฟส 2) — เว้นที่ปุ่มไว้

## 7. Edge cases
- คำเดียวกันเก็บซ้ำ → ไม่สร้างซ้ำ แจ้ง "อยู่ในคลังแล้ว"
- ไม่ login → vault ใน local DB, merge ตอน login (ถ้าชน: เก็บ due ที่ใกล้กว่า)
- ไม่มีความหมายไทย → โชว์อังกฤษ + ป้าย "ยังไม่มีคำแปลไทย"

## 8. ยังไม่ตัดสินใจ
- ชุดเริ่มต้น 20 คำ ใครเลือก (Claude draft → เจ้าของตรวจ)

## 9. เฟสถัดไป
- tap-to-translate ในหน้าอ่านเรียก `vaultAdd` ตัวเดียวกัน
- รากศัพท์: `vocab.root_ar` → หน้า "คำในตระกูลเดียวกัน"
- คำสั่งเสียง "เก็บคำนี้" → เรียก `vaultAdd`
- แจ้งเตือน "ถึงเวลาทบทวน N คำ" ใช้ `dueToday`
