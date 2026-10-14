# MEMORY — ข้อควรรู้ / กับดัก / สิ่งที่เรียนรู้ (ไม่อยู่ในโค้ด)

> อ่านก่อนแตะโค้ด · เพิ่มทุกครั้งที่เจออะไรที่ "ถ้ารู้ก่อนจะไม่เสียเวลา"
> รูปแบบ: หัวข้อสั้น → เกิดอะไร → ทำยังไง

## โปรเจกต์
- **ที่มา:** concept มาจากบทสนทนากับ Gemini (`~/Downloads/draft-conversation-hlog.md`, 2026-10-14) — ไอเดียหลายอย่างในนั้น Gemini เสนอ ไม่ใช่เจ้าของเลือก ดู ✅/💡 ใน `CONCEPT.md`
- **เจ้าของ:** คุณวี — เคยเป็นโปรแกรมเมอร์, SEO 15 ปี, ใช้ Astro + Bun อยู่แล้ว (TidRank, MUTEC), อยากให้ AI เขียนเป็นหลัก → เลือกเครื่องมือที่ AI เขียนแม่น/ประหยัด token
- **โฟลเดอร์เดิมชื่อ `hloghadith`** เปลี่ยนเป็น `hlog` เมื่อ 2026-10-14

## ข้อมูล Hadith
- (จะเติมเมื่อ import จริง: quirks ของ dataset, เลขที่ไม่ตรงกันระหว่างแหล่ง, encoding ของ tashkeel ฯลฯ)

## ภาษา / การแสดงผล
- อาหรับเป็น RTL + มีสระลอย (tashkeel) — ต้องเลือก font ที่รองรับ (เช่น Amiri, Scheherazade, Noto Naskh Arabic) ทดสอบบน Android ด้วยเพราะ render ต่างจาก iOS
- ไทย/พม่า/เขมร ไม่มีช่องว่างระหว่างคำ — การตัดบรรทัดและ highlight รายคำต้องใช้ word segmentation (ICU) ไม่ใช่ split space
- สะกดไทย: **หะดีษ** (ไม่ใช่ ฮาดิษ ที่ Gemini ใช้) · ซอฮีฮฺ / ฮะซัน / ดะอีฟ · ดู `GLOSSARY.md`

## Cloudflare
- D1 ฟรี 5 GB, 5M row read/วัน, 100k write/วัน — เขียนผู้ใช้ต้อง batch (ไม่ยิงทีละ event)
- Workers free: 10ms CPU/req — งานหนัก (สร้าง quote image, embedding) ต้องระวัง หรือใช้ Workers AI / queue

## Expo
- (จะเติม: EAS build free tier quota, แจ้งเตือนบน iOS ต้องขอ permission ตอนเหมาะสม ฯลฯ)
