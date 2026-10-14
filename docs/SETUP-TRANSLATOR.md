# ตั้งค่าบริการแปล (Microsoft Translator) — เจ้าของทำครั้งเดียว

> ทำไมต้องมี: ให้คำศัพท์ที่แปลถูกบริบท (ตัวสำรองที่ไม่ใช้ key แปลคำเดี่ยวผิดได้) · ฟรี 2 ล้านตัวอักษร/เดือน (เกินแล้วหยุด ไม่เก็บเงินถ้าเลือก tier F0)
1. สมัคร/ล็อกอิน Azure ที่ https://portal.azure.com (ต้องยืนยันบัตรครั้งแรก แต่ F0 ไม่คิดเงิน)
2. สร้างทรัพยากร **Translator** → ตัวเลือก Pricing tier = **Free (F0)** → ตั้งชื่อ → Create
3. เปิดทรัพยากร → **Keys and Endpoint** → คัดลอก **KEY 1** และ **Location/Region** (เช่น southeastasia)
4. ทดสอบในเครื่อง: สร้างไฟล์ `apps/api/.dev.vars` (ไฟล์นี้ไม่ขึ้น GitHub) ใส่
   ```
   MS_TRANSLATOR_KEY=<KEY 1>
   MS_TRANSLATOR_REGION=<region>
   ```
5. ตอนปล่อยจริง: `cd apps/api && bunx wrangler secret put MS_TRANSLATOR_KEY` และ `... MS_TRANSLATOR_REGION`
**อย่าส่ง key ในแชทหรือ commit เข้า git**
