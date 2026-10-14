// แบรนด์จุดเดียว — แก้ที่นี่ ทุกหน้า (แอป เว็บ แชร์ store listing) เปลี่ยนตาม
// ยังไม่มีโลโก้: ใช้ wordmark ตัวอักษร "Hlog" (ดู docs/design/ui-system.md §6) เมื่อได้โลโก้ให้เปลี่ยน logo.kind
export const brand = {
  name: "Hlog",
  slogan: "Log Hadith on your daily wisdom",       // ถ้อยคำของเจ้าของ (CONCEPT.md) ❓ ตัวสุดท้ายยังไม่ล็อก
  storeTitle: "Hlog: Hadith, Quiz & Books",
  logo: { kind: "wordmark" as "wordmark" | "image", text: "Hlog", image: null as string | null },
  user: "Hlogger",
  domain: "hlog.app",                              // ❓ ยังไม่ได้จดโดเมน
  scheme: "hlog",
} as const;
