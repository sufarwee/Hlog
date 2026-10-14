// เลือกคำในข้อความอังกฤษแบบ Kindle: แยกข้อความเป็น token (คำ / ช่องว่าง+เครื่องหมาย) เพื่อให้แตะทีละคำและขยายช่วงได้
// + คำใบ้สำหรับบัตรทบทวน (หยิบคำสำคัญจากคำแปลจริง ไม่ใช่ข้อความที่ AI เขียนเอง)
export interface Token { text: string; word: boolean; /** ลำดับของ "คำ" (นับเฉพาะ word) · ไม่ใช่คำ = -1 */ wi: number }

const WORD = /[\p{L}\p{M}][\p{L}\p{M}'’\-]*/gu;

export function tokenize(text: string): Token[] {
  const out: Token[] = []; let last = 0, wi = 0;
  for (const m of text.matchAll(WORD)) {
    const i = m.index!;
    if (i > last) out.push({ text: text.slice(last, i), word: false, wi: -1 });
    out.push({ text: m[0], word: true, wi: wi++ }); last = i + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), word: false, wi: -1 });
  return out;
}

/** ช่วงคำที่เลือก (ดัชนีคำ รวมปลายทั้งสองด้าน) → ข้อความต้นฉบับ (รวมช่องว่างระหว่างคำ) */
export function sliceWords(tokens: readonly Token[], from: number, to: number): string {
  const a = Math.min(from, to), b = Math.max(from, to);
  const i = tokens.findIndex((t) => t.wi === a), j = tokens.findIndex((t) => t.wi === b);
  if (i < 0 || j < 0) return "";
  return tokens.slice(i, j + 1).map((t) => t.text).join("");
}

export const wordCount = (tokens: readonly Token[]) => tokens.reduce((n, t) => n + (t.word ? 1 : 0), 0);

/** ตัดเครื่องหมายหัวท้าย + 's เพื่อค้นความหมาย */
export function lookupForm(selection: string): string {
  return selection.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "").replace(/['’]s$/i, "").trim();
}

/** ลิงก์ค้นความหมาย (เปิดนอกแอป — ผู้ใช้กดเอง · ไม่ได้เก็บคำแปลของเครื่องแปลไว้ในแอป) */
export const translateUrl = (text: string, to = "th") => `https://translate.google.com/?sl=en&tl=${to}&text=${encodeURIComponent(lookupForm(text))}&op=translate`;

const STOP = new Set(("about above after again against allah also because been before being between both could does doing during each from further have having here herself himself into itself just more most myself once only other ourselves over same should some such than that their theirs them themselves then there these they this those through under until very were what when where which while who whom will with would your yours yourself yourselves messenger prophet peace blessings upon pleased reported narrated said say says others other anything something everything whoever whatever things thing person people").split(" "));

/** คำสำคัญสำหรับ "ใบ้": คำที่ยาวและไม่ใช่คำทั่วไป เรียงตามลำดับที่ปรากฏในข้อความ */
export function hintKeywords(text: string, n = 3): string[] {
  // ตัดส่วนนำของผู้รายงาน ("Abu Hurayrah (may Allah be pleased with him) reported: The Messenger of Allah said, ...") ออก — ชื่อคนไม่ใช่คำศัพท์สำคัญ
  const body = text.replace(/^[^"“]{0,160}?(?:reported|narrated|said|stated|related)\b[^:"“]{0,60}[:,]\s*/i, "").replace(/^(?:the )?messenger of allah\b[^:"“]{0,90}(?:said|saying)\b[:,]?\s*/i, "") || text;
  const seen = new Set<string>(), cand: Array<{ w: string; pos: number; len: number }> = [];
  tokenize(body).filter((t) => t.word).forEach((t, pos) => {
    const w = t.text.toLowerCase().replace(/['’]s$/, "");
    if (w.length < 5 || STOP.has(w) || seen.has(w)) return;
    seen.add(w); cand.push({ w, pos, len: w.length });
  });
  return cand.sort((a, b) => b.len - a.len || a.pos - b.pos).slice(0, n).sort((a, b) => a.pos - b.pos).map((c) => c.w);
}

/** UUID v4 ที่ใช้ได้ทุกที่ (Hermes บนมือถือไม่มี crypto แบบเบราว์เซอร์) — ใช้เป็น id แถวเท่านั้น ไม่ใช่ความลับ */
export function makeUuid(): string {
  const c = (globalThis as any).crypto;
  if (c?.randomUUID) return c.randomUUID();
  const h = (n: number) => Math.floor(Math.random() * n).toString(16);
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => (ch === "x" ? h(16) : ((8 + Math.floor(Math.random() * 4)).toString(16))));
}
