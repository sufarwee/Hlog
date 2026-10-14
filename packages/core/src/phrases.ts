// แบ่งคำแปลหะดีษเป็น "วลีสั้น" สำหรับโหมด Reels (จำง่าย เว้นวรรคดี) — แบ่งตามเครื่องหมายวรรคตอนก่อน แล้วค่อยตัดตามความยาว
// ไทยไม่เว้นวรรคระหว่างคำ → ใช้ความยาวตัวอักษรแทนจำนวนคำ

const NB = "\u00A0";                                    // ใช้ผูกคำในวงเล็บเป็นก้อนเดียว (ไม่ตัดกลางวงเล็บ)
const TAIL = new Set("the a an of to in on at and but or who that which is are was with for not be he she it his her their as by from than if when".split(" "));
const BREAK = /([,;:.!?،؛…—–]+["”’)\]]*|["“”]+)/;
const MAX_WORDS = 8, MAX_CHARS_TH = 38, MIN_CHARS = 10;

const SP = /[ \t\n]+/;
function wordLen(s: string) { const t = s.trim(); return /[ \t\n]/.test(t) ? t.split(SP).length : Math.ceil(t.length / 5); }

/** ตัดวลียาวที่ช่องว่างใกล้กึ่งกลาง/ตามเพดาน */
function splitLong(s: string, lang: string): string[] {
  const t = s.trim();
  if (lang === "th" ? t.length <= MAX_CHARS_TH * 1.4 : wordLen(t) <= MAX_WORDS) return [t];
  const words = t.split(SP);
  if (words.length < 2) return [t];                       // ไทยไม่มีช่องว่างให้ตัด → คงทั้งก้อน
  const out: string[] = []; let cur: string[] = [];
  for (const w of words) {
    cur.push(w);
    const over = lang === "th" ? cur.join(" ").length >= MAX_CHARS_TH : cur.length >= MAX_WORDS - 1;
    if (over) {
      const carry: string[] = [];                          // คำเชื่อมท้ายวลี (the/who/of …) ย้ายไปขึ้นต้นวลีถัดไป
      while (lang !== "th" && cur.length > 2 && TAIL.has(cur[cur.length - 1]!.toLowerCase().replace(/[^a-z]/g, ""))) carry.unshift(cur.pop()!);
      out.push(cur.join(" ")); cur = carry;
    }
  }
  if (cur.length) { if (out.length && wordLen(cur.join(" ")) <= 2 && lang !== "th") out[out.length - 1] += " " + cur.join(" "); else out.push(cur.join(" ")); }
  return out;
}

export function chunkPhrases(text: string, lang = "en"): string[] {
  const clean = text.replace(/\s+/g, " ").trim().replace(/\([^)]*\)/g, (m) => m.replace(/ /g, NB));
  if (!clean) return [];
  const parts = clean.split(BREAK);
  const phrases: string[] = [];
  for (let i = 0; i < parts.length; i += 2) {
    const body = parts[i] ?? "", punct = parts[i + 1] ?? "";
    const seg = (body + (punct.startsWith('"') || punct.startsWith("“") ? "" : punct)).trim();
    if (!seg) continue;
    phrases.push(...splitLong(seg, lang));
  }
  // รวมวลีที่สั้นเกิน (เช่น "said:") เข้ากับวลีถัดไป
  const merged: string[] = [];
  for (const p of phrases) {
    const prev = merged[merged.length - 1];
    if (prev !== undefined && (prev.length < MIN_CHARS || wordLen(prev) <= 1) && lang !== "th") merged[merged.length - 1] = prev + " " + p;
    else if (prev !== undefined && p.length < 3) merged[merged.length - 1] = prev + p;
    else merged.push(p);
  }
  return merged.map((m) => m.replaceAll(NB, " ").replace(/^["“”\s]+|["“”\s]+$/g, "").trim() || m).filter(Boolean);
}

const INTRO_END = /(:|กล่าวว่า|เล่าว่า|รายงานว่า|ว่า)\s*:?$|\b(said|reported|narrated|stated|related|saying)\s*[:,]?$/i;
/** จำนวนวลีแรกที่เป็นส่วนนำของผู้รายงาน ("X รายงานว่า: ท่านเราะซูลุลลอฮ์ ... กล่าวว่า:") — ใน Reels แสดงเล็กและจาง ก่อนถึงตัวบท */
export function introCount(phrases: readonly string[]): number {
  let last = -1;
  for (let i = 0; i < Math.min(4, phrases.length - 1); i++) if (INTRO_END.test(phrases[i]!.trim())) last = i;
  return last + 1;
}
