# auth-login — ล็อกอินให้ง่ายและเร็วที่สุด

> สถานะ: ✅ แนวทาง approved (เจ้าของสั่ง 2026-10-14) · API พร้อม (Better Auth) · ตรรกะลำดับปุ่มอยู่ `packages/core/src/login.ts` (มี test) · decisions: D-016, D-018

## 1. หลักการ
1. **หน้า login เป็นหน้าแรกที่เจอครั้งแรกที่เปิดแอป (D-019)** แต่ **ข้ามได้เสมอ** ("ข้ามไปก่อน") และกลับมา login ทีหลังได้ที่ `ฉัน → เก็บข้อมูลข้ามเครื่อง` · ไม่ login = ใช้ได้ครบทุกฟีเจอร์ในเครื่อง · login คือ "เก็บข้อมูลไว้ข้ามเครื่อง" (bookmark, คลังคำศัพท์, ความคืบหน้าเกม)
2. **ไม่มีฟอร์ม** — ไม่มีอีเมล/รหัสผ่าน/ยืนยันอีเมล/ตั้งชื่อ ชื่อและรูปมาจาก provider อัตโนมัติ
3. **แตะครั้งเดียวถึงเสร็จ** — ให้ใช้ flow ที่เร็วที่สุดของแต่ละแพลตฟอร์ม (`loginFlow`)
4. **ปุ่มที่น่าจะกดขึ้นก่อน** (`loginOrder`): ครั้งที่ใช้ล่าสุด → LINE (ไทย/ญี่ปุ่น/ไต้หวัน) → iOS: Apple / Android: Google → ที่เหลือ · Android ไม่แสดง Apple
5. **ข้อมูลไม่หาย** — ข้อมูลที่ใช้ก่อน login ถูก merge ขึ้นบัญชีให้เองตอน login ครั้งแรก ไม่ถามว่าจะเอาไหม

## 1.1 Onboarding ครั้งแรก — 2 หน้าเท่านั้น (state machine: `packages/core/src/onboarding.ts`)
```
เปิดครั้งแรก ─▶ [1 Login]  ──login สำเร็จ──┐
                  │ "ข้ามไปก่อน"            ├─▶ [2 ตั้งค่าเริ่มต้น หน้าเดียว] ─▶ เข้าแอป (แท็บ อ่าน)
                  └─────────────────────────┘      ภาษาของฉัน · เปิดแอปแบบสุ่ม/ถามอารมณ์ · ธีม
                                                    ข้ามได้ → ใช้ค่าเริ่มต้นตามประเทศของเครื่อง
```
- หน้า 2 ทุกตัวเลือกมีค่าเริ่มต้นแล้ว (ภาษาตามประเทศ, สุ่ม, ธีมตามระบบ) ปุ่มเดียว "เริ่มเลย" — ไม่ต้องตัดสินใจอะไรก็ผ่านได้ใน 1 แตะ
- ข้าม login แล้วบันทึกเวลา → ถามซ้ำแบบเบาเมื่อทำ action ที่มีค่า (bookmark / เก็บคำศัพท์ / เล่นจบ) ครบ 3 ครั้ง และไม่ถามซ้ำภายใน 14 วัน (`shouldPromptLogin`)
- ถ้า login สำเร็จบนเครื่องที่เคยตั้งค่าไว้ (มี profile บน server) → ข้ามหน้า 2 ใช้ค่าจากบัญชี

## 2. หน้าจอ login (เต็มจอครั้งแรก · ครั้งต่อๆ ไปเป็น bottom sheet)
```
┌────────────────────────────────────┐
│              Hlog                  │  ← wordmark ตัวอักษร (ยังไม่มีโลโก้) + slogan จาก brand.ts
│   Log Hadith on your daily wisdom  │
│                                    │
│  [ ■ ต่อด้วย LINE            ]     │  ← ปุ่มแรก = ปุ่มที่น่าจะกดที่สุด (accent เต็ม — ปุ่มหลักหน้านี้)
│  [   ต่อด้วย Google          ]     │  ← ปุ่มรอง ghost/ขอบ
│  [   ต่อด้วย Apple           ]     │
│  [   ต่อด้วย Microsoft       ]     │
│                                    │
│          ข้ามไปก่อน  ›             │  ← ปุ่มข้อความ ชัดเจน กดง่าย (ไม่ซ่อน ไม่เล็กเกินไป)
│  เมื่อต่อ แปลว่ายอมรับ เงื่อนไข · ความเป็นส่วนตัว │
└────────────────────────────────────┘
```
- ครั้งแรก = เต็มจอ (onboarding) · หลังจากนั้นเรียกเป็น bottom sheet จาก `ฉัน → เก็บข้อมูลข้ามเครื่อง` หรือคำเชิญเบาๆ ตาม `shouldPromptLogin`
- ข้อความปุ่ม "ต่อด้วย …" ตามกฎ provider (ใช้โลโก้ทางการของ Apple/Google/Microsoft/LINE ตาม brand guideline ของแต่ละเจ้า — ห้ามวาดเอง)
- ข้อผิดพลาด: ข้อความสั้น 1 บรรทัด + ปุ่ม "ลองอีกครั้ง" · ผู้ใช้กดยกเลิกใน sheet ของ provider = กลับมาหน้าเดิมเงียบๆ ไม่ขึ้น error
- หลังสำเร็จ: ปิด sheet, toast "เชื่อมต่อแล้ว" , แสดงชื่อ/รูปที่แท็บ `ฉัน` — ไม่มีหน้า welcome/ตั้งค่าเพิ่ม

## 3. Flow เร็วที่สุดแยกตาม provider
| provider | iOS | Android | Web |
|---|---|---|---|
| **Apple** | native sheet (Face ID) → ส่ง `idToken` ไป `/auth/sign-in/social` | ไม่แสดง | OAuth redirect |
| **Google** | native sheet → `idToken` | native sheet → `idToken` | OAuth redirect |
| **LINE** | สลับไปแอป LINE (ล็อกอินค้างอยู่แล้ว) กด "อนุญาต" ครั้งเดียว แล้วเด้งกลับ (`hlog://`) | เหมือน iOS | OAuth redirect |
| **Microsoft** | browser sheet (ASWebAuthenticationSession) | Custom Tab | OAuth redirect |
- ใช้ `@better-auth/expo` (เก็บ session ใน SecureStore, จัดการ deep link กลับ) — session ยาว 7 วัน ต่ออายุอัตโนมัติเมื่อใช้งาน จึงแทบไม่เจอหน้า login ซ้ำ
- `GET /auth-providers` บอกว่าเปิดอันไหน → แอปเรียก `loginOrder` แล้วโชว์เฉพาะที่เปิด; ไม่มี provider เปิดเลย = ซ่อนส่วน login ทั้งหมด (แอปยังใช้ได้)

## 4. ข้อมูลที่ใช้
- ตาราง `user`, `session`, `account`, `verification` (Better Auth) · `profiles` สร้างอัตโนมัติตอน login ครั้งแรก (ภาษา = locale เครื่อง, theme/open_mode จากค่าที่ตั้งไว้ในเครื่อง)
- เก็บในเครื่อง (ไม่ขึ้น server): `lastUsedLoginMethod`, `loginPromptDismissedAt`

## 5. Edge cases
- อีเมลเดียวกันจากหลาย provider → link เป็นบัญชีเดียว (trusted providers ใน `auth.ts`) · LINE ไม่ให้อีเมลเสมอไป → ถ้าไม่มีอีเมล สร้างบัญชีแยก (ผู้ใช้ link เองภายหลังได้ที่ `ฉัน → บัญชี`)
- Apple "ซ่อนอีเมล" (relay) → ใช้ได้ตามปกติ
- ออกจากระบบ: ข้อมูลในเครื่องยังอยู่ (ไม่ลบ) มีตัวเลือก "ลบข้อมูลในเครื่อง" แยกชัดเจน
- ลบบัญชี: ปุ่มใน `ฉัน → บัญชี` ลบ user + ข้อมูลทั้งหมดใน D1 (App Store บังคับให้มี)
- ไม่มีเน็ตตอน login → "ต้องมีอินเทอร์เน็ตเพื่อเข้าสู่ระบบ" ที่เหลือใช้ได้ปกติ

## 6. ยังไม่ตัดสินใจ
- slogan ตัวสุดท้าย (ตอนนี้ใช้ของเจ้าของตามเดิม) · โลโก้ (ตอนนี้ wordmark)
- ลิงก์ เงื่อนไข / ความเป็นส่วนตัว: ต้องมีหน้าจริงก่อนส่ง store (App Store บังคับ)

## 7. เฟสถัดไป
- ผูกบัญชีเพิ่ม (link provider อื่น) ที่ `ฉัน → บัญชี`
- ถ้าต้องการเบอร์โทร: ดู D-016 ข้อ 5 (ตัดออกเพราะเสียเงิน)

## 8. ค่าที่ต้องกรอกตอนสมัคร provider (ตรวจกับ server จริงแล้ว)
Redirect / Callback URL = `{BETTER_AUTH_URL}/auth/callback/{providerId}`
| provider | providerId | ตัวอย่าง prod (ถ้าโดเมน api.hlog.app) | ตัวอย่าง dev |
|---|---|---|---|
| LINE ไทย | `line-th` | https://api.hlog.app/auth/callback/line-th | http://localhost:8787/auth/callback/line-th |
| LINE ญี่ปุ่น | `line-jp` | …/auth/callback/line-jp | |
| Google | `google` | …/auth/callback/google | |
| Microsoft | `microsoft` | …/auth/callback/microsoft | |
| Apple | `apple` | …/auth/callback/apple | (Apple ไม่รับ localhost — ทดสอบจริงบน prod/ngrok) |
- แอปเรียก `authClient.signIn.social({ provider })` ตัวเดียวสำหรับทุกวิธี (LINE = `line-th`/`line-jp`)
- **v1 ใช้ flow เปิดเบราว์เซอร์ระบบ (ASWebAuthenticationSession / Custom Tab) กับทุก provider** · "native sheet แตะครั้งเดียว" ของ Apple/Google (ส่ง `idToken`) ในข้อ 3 เป็นเป้าหมายรอบถัดไป เพราะต้องใช้ dev build + native module (`@react-native-google-signin`, `expo-apple-authentication`) ทดสอบใน Expo Go ไม่ได้
