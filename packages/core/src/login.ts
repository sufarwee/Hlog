// ลำดับปุ่ม login — ให้ "ปุ่มที่คนคนนั้นน่าจะกดมากที่สุด" ขึ้นก่อน เพื่อให้เร็วที่สุด (design/auth-login.md)
export type LoginMethod = "line" | "google" | "apple" | "microsoft";
export type Platform = "ios" | "android" | "web";

export interface LoginCtx {
  platform: Platform;
  country?: string;                // ISO-2 จาก locale/timezone เช่น "TH" "JP" "VN"
  lastUsed?: LoginMethod | null;   // จำจากครั้งก่อน (เก็บในเครื่อง)
  enabled: Partial<Record<LoginMethod, boolean>>; // จาก GET /auth-providers (เปิดเฉพาะที่ตั้ง secret แล้ว)
}

const LINE_COUNTRIES = new Set(["TH", "JP", "TW"]); // ประเทศที่ LINE นิยม (ตรงกับ channel line-th/line-jp)

export function loginOrder(ctx: LoginCtx): LoginMethod[] {
  const all: LoginMethod[] = ["line", "google", "apple", "microsoft"];
  const base: LoginMethod[] = [];
  const country = ctx.country?.toUpperCase();

  // 1) ที่ใช้ครั้งก่อน → ขึ้นก่อนเสมอ
  if (ctx.lastUsed) base.push(ctx.lastUsed);
  // 2) LINE มาก่อนในประเทศที่ LINE ครองตลาด
  if (country && LINE_COUNTRIES.has(country)) base.push("line");
  // 3) ตามแพลตฟอร์ม: iOS → Apple (sheet เดียว), Android → Google (sheet เดียว)
  if (ctx.platform === "ios") base.push("apple", "google");
  else base.push("google", "apple");
  // 4) ที่เหลือ
  base.push(...all);

  const seen = new Set<LoginMethod>();
  return base.filter((m) => {
    if (seen.has(m) || !ctx.enabled[m]) return false;
    // Apple login ไม่มีบน Android แบบ native — ขึ้นเฉพาะเมื่อเป็น iOS/web
    if (m === "apple" && ctx.platform === "android") return false;
    seen.add(m);
    return true;
  });
}

/** วิธีที่ "เร็ว" ที่สุดของแต่ละวิธีบนแต่ละแพลตฟอร์ม (ไว้เลือก flow ใน client) */
export function loginFlow(m: LoginMethod, p: Platform): "native-sheet" | "app-switch" | "browser" {
  if (p === "ios" && (m === "apple" || m === "google")) return "native-sheet";
  if (p === "android" && m === "google") return "native-sheet";
  if (m === "line") return "app-switch";   // เด้งไปแอป LINE ที่ล็อกอินอยู่แล้ว กด "อนุญาต" ครั้งเดียว
  return "browser";
}
