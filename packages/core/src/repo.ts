// คำสั่งดึงข้อมูลหะดีษจาก bundle — ใช้ชุดเดียวกันทั้งแอป (expo-sqlite) และ test (bun:sqlite)
// โครงสร้าง DB ในแอป: main = pack "base" (อาหรับ+เกรด+หมวด+อังกฤษ) · ATTACH pack "lang-xx" เป็น schema `lang` (คำแปล+คำอธิบายภาษาผู้ใช้)
import type { DisclaimerLevel } from "./disclaimer";
import { gradeTextTh, sortGrades } from "./grades";
import type { QuizPool } from "./quiz";

export type Query = (sql: string, params?: unknown[]) => Promise<any[]>;

/** บทที่เลือกให้ตามอารมณ์ พร้อมเจตนาที่ใช้แสดงป้ายหน้าการ์ด เช่น "ทำให้ใจเย็น" */
export interface MoodPick { id: number; intent: string; labelTh: string }
export interface PersonName { title: string | null; name: string; titleEn: string | null; nameEn: string; nameAr: string | null }
export interface GradeView { graderId: string; who: PersonName; grade: string; gradeNorm: string; gradeLocal: string }

/** ที่มาของข้อมูลแต่ละชั้น (อาหรับ/อังกฤษ/ภาษาท้องถิ่น) — มาจากตาราง sources เสมอ ไม่เขียนตายตัวใน UI (D-031) */
export interface SourceRef { id: string; name: string; url: string; version: string | null; attribution: string }

export interface BookInfo { id: string; nameAr: string; nameTh: string; nameEn: string; total: number; present: number }
export interface SectionInfo { bookNo: number; nameEn: string; total: number; present: number }
export interface HadithRow { id: number; hadithNo: string | null; grade: string | null; ar: string }

export interface HadithView {
  id: number;
  collection: string;
  collectionName: { ar: string; en: string; th: string };
  hadithNo: string | null;              // null = บทคัดสรรที่ไม่มีเลข 6 เล่ม → ใช้ refLabel (attribution)
  refLabel: string;
  textAr: string;
  matnAr: string | null;
  grade: string | null;                 // sahih | hasan | daif | mawdu | mixed | unknown
  /** เกรดจากผู้ตรวจแต่ละท่าน — เมื่อเห็นต่างกันต้องแสดงทุกท่าน (D-025) */
  grades: GradeView[];
  en: { title: string | null; text: string; attribution: string | null } | null;
  local: { lang: string; title: string | null; text: string; attribution: string | null; gradeText: string | null; status: string; disclaimerLevel: DisclaimerLevel; sourceName: string } | null;
  /** ที่มาแต่ละชั้น: ar = ตัวบท/เลข/เกรด · en/local = คำแปล (null ถ้าไม่มีชั้นนั้น) */
  sources: { ar: SourceRef; en: SourceRef | null; local: SourceRef | null };
  explanation: { text: string; hints: string[]; scholar: string; work: string; refPage: string } | null;
  topics: Array<{ id: number; name: string }>;
}

/** ที่อยู่ของข้อมูลภาษาผู้ใช้:
 *  - "main" = อยู่ใน DB หลักแล้ว (embedded.db มีไทยในตัว)
 *  - "lang" = pack ภาษาที่ดาวน์โหลดแล้ว ATTACH ... AS lang
 *  - null   = ยังไม่มีภาษานั้นในเครื่อง → ใช้อังกฤษ */
export type LangLocation = "main" | "lang" | null;
export function createRepo(q: Query, opts: { lang: string; location: LangLocation; explanations?: LangLocation }) {
  const loc = opts.lang === "en" ? "main" : opts.location;
  const L = loc === "lang" ? "lang." : "";                                // schema ของคำแปลท้องถิ่น
  const localLang = loc === null ? "en" : opts.lang;

  /** บทที่ "ใช้แสดงประจำวัน" ได้: มีคำแปลภาษาผู้ใช้ + เกรดไม่อ่อน/ไม่ปลอม */
  const POOL = `select h.id from hadiths h join ${L}translations t on t.hadith_id = h.id and t.lang = ? and t.is_primary = 1
                where coalesce(h.grade,'unknown') not in ('daif','mawdu')`;

  async function getHadith(id: number): Promise<HadithView | null> {
    const [h] = await q(`select h.*, c.name_ar, c.name_en, c.name_th, c.compiler_title_th, c.compiler_title_en, c.compiler_th, c.compiler_en, c.compiler_ar
       from hadiths h join collections c on c.id = h.collection where h.id = ?`, [id]);
    if (!h) return null;
    const grades = await q(`select hg.grader, hg.grade, hg.grade_norm, g.title_th, g.title_en, g.name_th, g.name_en, g.name_ar
       from hadith_grades hg left join graders g on g.id = hg.grader where hg.hadith_id = ? order by hg.grader = 'compilation' desc, hg.grader`, [id]);
    const [en] = await q(`select t.title, t.text, t.attribution_text, t.source_id from translations t where t.hadith_id = ? and t.lang = 'en' order by (t.source_id = 'hadeethenc') desc, t.is_primary desc limit 1`, [id]);
    const [loc] = localLang === "en" ? [] : await q(
      `select t.lang, t.title, t.text, t.attribution_text, t.grade_text, t.status, t.disclaimer_level, s.name source_name, t.source_id
       from ${L}translations t join sources s on s.id = t.source_id where t.hadith_id = ? and t.lang = ? and t.is_primary = 1 limit 1`, [id, localLang]);
    const exSchema = opts.explanations === undefined ? (localLang === "en" ? null : loc) : opts.explanations;
    const [ex] = exSchema === null ? [] : await q(`select text, hints, scholar, work, ref_page from ${exSchema === "lang" ? "lang." : ""}explanations
       where hadith_id = ? and lang = ? and status in ('source_approved','reviewed','verified') limit 1`, [id, localLang]);
    const topics = await q(`select t.id, coalesce(t.name_th, t.name_en) name from hadith_topics ht join topics t on t.id = ht.topic_id
       where ht.hadith_id = ? and t.source_id <> 'hlog-curation' order by t.sort limit 6`, [id]);
    const srcIds = [...new Set([h.source_id, en?.source_id, loc?.source_id].filter(Boolean))] as string[];
    const srcRows = srcIds.length ? await q(`select id, name, url, version, attribution from sources where id in (${srcIds.map(() => "?").join(",")})`, srcIds) : [];
    const ref = (sid: string | undefined): SourceRef | null => { const r = srcRows.find((x) => x.id === sid); return r ? { id: r.id, name: r.name, url: r.url, version: r.version, attribution: r.attribution } : null; };
    return {
      id: h.id, collection: h.collection, collectionName: { ar: h.name_ar, en: h.name_en, th: h.name_th },
      hadithNo: h.hadith_no, refLabel: h.ref_label, textAr: h.text_ar, matnAr: h.matn_ar, grade: h.grade,
      grades: sortGrades(grades.map((g): GradeView => {
        const comp = g.grader === "compilation";
        const th = opts.lang === "th";   // ภาษาอื่นยังไม่มีชื่อแปล → ใช้อังกฤษ (เพิ่มคอลัมน์ name_<lang> ได้ใน graders.json)
        const who: PersonName = comp
          ? { title: th ? h.compiler_title_th : h.compiler_title_en, name: th ? h.compiler_th : h.compiler_en, titleEn: h.compiler_title_en, nameEn: h.compiler_en, nameAr: h.compiler_ar }
          : { title: th ? g.title_th : g.title_en, name: (th ? g.name_th : g.name_en) ?? g.grader, titleEn: g.title_en, nameEn: g.name_en ?? g.grader, nameAr: g.name_ar };
        return { graderId: g.grader, who, grade: g.grade, gradeNorm: g.grade_norm, gradeLocal: th ? gradeTextTh(comp ? "Sahih" : g.grade) : (comp ? "Sahih" : g.grade) };
      })),
      en: en ? { title: en.title, text: en.text, attribution: en.attribution_text } : null,
      local: loc ? { lang: loc.lang, title: loc.title, text: loc.text, attribution: loc.attribution_text, gradeText: loc.grade_text,
        status: loc.status, disclaimerLevel: loc.disclaimer_level, sourceName: loc.source_name } : null,
      sources: { ar: ref(h.source_id)!, en: ref(en?.source_id), local: ref(loc?.source_id) },
      explanation: ex ? { text: ex.text, hints: safeJson(ex.hints), scholar: ex.scholar, work: ex.work, refPage: ex.ref_page } : null,
      topics: topics.map((t) => ({ id: t.id, name: t.name })),
    };
  }

  /** รายการคัมภีร์ (6 เล่มหลัก) พร้อมจำนวนทั้งหมดและจำนวนที่มีในเครื่อง — ใช้หน้า "อ่านตามเล่ม" */
  async function books(): Promise<BookInfo[]> {
    return (await q(`select c.id, c.name_ar, c.name_th, c.name_en,
        (select coalesce(sum(total),0) from book_sections s where s.collection = c.id) total,
        (select count(*) from hadiths h where h.collection = c.id) present
      from collections c where c.id <> 'hadeethenc' order by c.sort`)).map((r) => ({ id: r.id, nameAr: r.name_ar, nameTh: r.name_th, nameEn: r.name_en, total: r.total, present: r.present }));
  }
  /** เล่มย่อยของคัมภีร์ (เลขเล่ม + ชื่ออังกฤษตามต้นฉบับ — ไม่มีชื่อไทย ห้ามแต่งเอง) */
  async function sections(collection: string): Promise<SectionInfo[]> {
    return (await q(`select s.book_no, s.name_en, s.total,
        (select count(*) from hadiths h where h.collection = s.collection and h.book_no = s.book_no) present
      from book_sections s where s.collection = ? order by (s.book_no = 0), s.book_no`, [collection]))
      .map((r) => ({ bookNo: r.book_no, nameEn: r.name_en, total: r.total, present: r.present }));
  }
  /** หะดีษในเล่มย่อย เรียงตามเลข — ar = ท้ายข้อความ (ส่วนตัวบท ไม่ใช่สายรายงาน) ย่อสำหรับรายการ */
  async function sectionHadith(collection: string, bookNo: number, limit = 30, offset = 0): Promise<HadithRow[]> {
    return (await q(`select id, hadith_no, grade, substr(text_ar, -140) ar from hadiths where collection = ? and book_no = ?
      order by cast(hadith_no as real), hadith_no limit ? offset ?`, [collection, bookNo, limit, offset]))
      .map((r) => ({ id: r.id, hadithNo: r.hadith_no, grade: r.grade, ar: r.ar }));
  }

  /** หะดีษประจำวัน: ทุกคนที่ใช้ภาษาเดียวกันได้บทเดียวกันในวันเดียวกัน (แชร์แล้วตรงกัน) */
  async function motto(dateKey: string): Promise<number | null> {
    const ids = (await q(`${POOL} order by h.id`, [localLang])).map((r) => r.id as number);
    if (!ids.length) return null;
    return ids[hashString(dateKey) % ids.length]!;
  }

  /** ชุดหะดีษรายวันสำหรับ Reels: n บทสั้น เศาะฮีห์/ไม่อ่อน มีคำแปลภาษาผู้ใช้ — ทุกคนที่ใช้ภาษาเดียวกันได้ชุดเดียวกันในวันเดียวกัน (จบเป็นชุด ไม่ไหลไม่รู้จบ) */
  async function dailySet(dateKey: string, n = 8): Promise<number[]> {
    const ids = (await q(`${POOL} and h.is_short = 1 order by h.id`, [localLang])).map((r) => r.id as number);
    if (ids.length <= n) return ids;
    const out: number[] = []; let i = hashString(dateKey) % ids.length; const step = 1 + (hashString(dateKey + "#") % Math.max(1, Math.floor(ids.length / n)));
    while (out.length < n) { const id = ids[i % ids.length]!; if (!out.includes(id)) out.push(id); i += step + (out.length % 3); }
    return out;
  }

  async function random(n = 1, exclude: number[] = []): Promise<number[]> {
    const ex = exclude.length ? `and h.id not in (${exclude.map(() => "?").join(",")})` : "";
    return (await q(`${POOL} ${ex} order by random() limit ?`, [localLang, ...exclude, n])).map((r) => r.id);
  }

  async function moods(): Promise<Array<{ slug: string; emoji: string; nameTh: string; nameEn: string; comfortTh: string | null; comfortEn: string | null }>> {
    return (await q(`select slug, emoji, name_th, name_en, comfort_th, comfort_en from moods order by sort`))
      .map((m) => ({ slug: m.slug, emoji: m.emoji, nameTh: m.name_th, nameEn: m.name_en, comfortTh: m.comfort_th, comfortEn: m.comfort_en }));
  }

  /** ตามอารมณ์แบบฉลาด: ส่งหะดีษตาม "เจตนา" ของอารมณ์นั้นตามลำดับ (เช่น โกรธ → ทำให้ใจเย็น แล้ว ปลอบใจ · ท้อ → ปลอบใจ แล้ว ปลุกให้สู้)
   *  - ใช้ตาราง mood_picks เฉพาะบทที่ "คนตรวจแล้ว" (source ≠ model) ที่มีคำแปลภาษาผู้ใช้ และเกรดไม่อ่อน/ปลอม — โมเดลความหมายใช้จัดอันดับ/หาผู้สมัคร ไม่ได้ตัดสินแทนคน
   *  - สุ่มแบบถ่วงน้ำหนักจาก 12 อันดับแรกของแต่ละเจตนา (อันดับสูงมีโอกาสมากกว่า) → วันต่างกันได้บทต่างกัน ไม่วนบทเดิม
   *  - exclude = บทที่เพิ่งเห็น (แอปจำไว้) · ถ้าเจตนาไหนหมดบท → เติมจากเจตนาถัดไป · ไม่มี mood_picks → ตกไปใช้ byMood แบบเดิม */
  async function pickForMood(slug: string, o: { n?: number; exclude?: number[]; rng?: () => number } = {}): Promise<MoodPick[]> {
    const n = o.n ?? 2, rng = o.rng ?? Math.random, exclude = new Set(o.exclude ?? []);
    const rows = await q(`select mp.intent, mp.intent_no, mp.intent_label_th label, mp.hadith_id id, mp.rank from mood_picks mp join moods m on m.id = mp.mood_id
      join hadiths h on h.id = mp.hadith_id
      where m.slug = ? and coalesce(h.grade,'unknown') not in ('daif','mawdu')
        and mp.source <> 'model'   -- ส่งเฉพาะบทที่คนตรวจแล้ว (เจ้าของ/Claude) — บทที่โมเดลหามาอย่างเดียวไม่ถูกส่ง (D-027)
        and exists (select 1 from ${L}translations t where t.hadith_id = mp.hadith_id and t.lang = ? and t.is_primary = 1)
      order by mp.intent_no, mp.rank`, [slug, localLang]);
    const intents: string[] = []; for (const r of rows) if (!intents.includes(r.intent)) intents.push(r.intent);
    const out: MoodPick[] = [], taken = new Set<number>(exclude);
    const take = (intent: string) => {
      const pool = rows.filter((r) => r.intent === intent && !taken.has(r.id)).slice(0, 12);
      if (!pool.length) return false;
      const w = pool.map((_, k) => 1 / (k + 1)); let x = rng() * w.reduce((a, b) => a + b, 0), k = 0;
      while (k < pool.length - 1 && (x -= w[k]!) > 0) k++;
      const r = pool[k]!; taken.add(r.id); out.push({ id: r.id, intent: r.intent, labelTh: r.label }); return true;
    };
    for (let i = 0; out.length < n && i < n * 4; i++) {
      const intent = intents[i % Math.max(1, intents.length)]; if (!intent) break;
      take(intent) || intents.find((x) => x !== intent && take(x));
      if (intents.length && i >= intents.length * 3) break;
    }
    if (out.length < n) for (const id of await byMood(slug, n - out.length, [...taken])) out.push({ id, intent: "fallback", labelTh: "" });
    return out;
  }

  /** (เดิม) ตามอารมณ์จากหมวดหะดีษ — ใช้เป็นตัวสำรอง */
  async function byMood(slug: string, n = 2, exclude: number[] = []): Promise<number[]> {
    const ex = exclude.length ? `and ht.hadith_id not in (${exclude.map(() => "?").join(",")})` : "";
    const base = `from hadith_topics ht join mood_topics mt on mt.topic_id = ht.topic_id join moods m on m.id = mt.mood_id
                  join hadiths h on h.id = ht.hadith_id where m.slug = ? and coalesce(h.grade,'unknown') not in ('daif','mawdu') ${ex}`;
    const first = (await q(`select distinct ht.hadith_id id ${base} and exists (select 1 from ${L}translations t where t.hadith_id = ht.hadith_id and t.lang = ? and t.is_primary = 1)
                            order by mt.weight desc, random() limit ?`, [slug, ...exclude, localLang, n])).map((r) => r.id);
    if (first.length >= n) return first;
    const more = (await q(`select distinct ht.hadith_id id ${base} order by mt.weight desc, random() limit ?`, [slug, ...exclude, n * 3]))
      .map((r) => r.id).filter((id) => !first.includes(id));
    return [...first, ...more].slice(0, n);
  }

  /** ข้อมูลสำหรับสร้างโจทย์ควิซ (ดึงครั้งเดียวต่อรอบเล่น) — เฉพาะบทที่มีคำแปลภาษาผู้ใช้ เกรดไม่อ่อน/ปลอม */
  async function quizPool(): Promise<QuizPool> {
    const COLL = ["bukhari", "muslim", "abudawud", "tirmidhi", "nasai", "ibnmajah"];
    const colls = await q(`select id, name_th, name_en from collections where id in (${COLL.map(() => "?").join(",")}) order by sort`, COLL);
    const cname = new Map(colls.map((c) => [c.id as string, (localLang === "th" ? c.name_th : c.name_en) as string]));
    const local = await q(`select h.id hadith_id, h.collection, h.hadith_no, h.ref_label, h.text_ar, t.text from hadiths h
        join ${L}translations t on t.hadith_id = h.id and t.lang = ? and t.is_primary = 1
        where coalesce(h.grade,'unknown') not in ('daif','mawdu')`, [localLang]);
    const collections = local.filter((r) => COLL.includes(r.collection) && r.hadith_no).map((r) => ({
      hadithId: r.hadith_id, text: r.text, textAr: r.text_ar, collection: r.collection, collectionName: cname.get(r.collection)!, refLabel: r.ref_label }));

    // หมวดระดับ 2 (ลูกของหมวดหลัก) ที่มีหะดีษภาษาผู้ใช้ ≥ 6 บท → ตอบได้และมีตัวเลือกลวงพอ
    const topics = await q(`select id, parent_id, coalesce(name_th, name_en) name from topics where source_id = 'hadeethenc' and parent_id is not null`);
    const parent = new Map(topics.map((t) => [t.id as number, t.parent_id as number | null]));
    const roots = new Set<number>((await q(`select id from topics where source_id = 'hadeethenc' and parent_id is null`)).map((r) => r.id));
    const lvl2 = (id: number): number | null => { let cur = id; for (let i = 0; i < 6; i++) { const p = parent.get(cur) ?? null; if (p === null) return null; if (roots.has(p)) return cur; cur = p; } return null; };
    const name = new Map(topics.map((t) => [t.id as number, t.name as string]));
    const ht = await q(`select ht.hadith_id, ht.topic_id from hadith_topics ht join topics t on t.id = ht.topic_id where t.source_id = 'hadeethenc'`);
    const byHadith = new Map<number, number>();
    for (const r of ht) { const t2 = lvl2(r.topic_id); if (t2 !== null && !byHadith.has(r.hadith_id)) byHadith.set(r.hadith_id, t2); }
    const count = new Map<number, number>(); for (const r of local) { const t2 = byHadith.get(r.hadith_id); if (t2 !== undefined) count.set(t2, (count.get(t2) ?? 0) + 1); }
    const good = new Set([...count].filter(([id, n]) => n >= 6 && (localLang !== "th" || /[\u0E00-\u0E7F]/.test(name.get(id) ?? ""))).map(([id]) => id));
    const topicRows = local.flatMap((r) => { const t2 = byHadith.get(r.hadith_id); return t2 !== undefined && good.has(t2) ? [{ hadithId: r.hadith_id, text: r.text, textAr: r.text_ar, topicId: t2, topicName: name.get(t2)!, refLabel: r.ref_label }] : []; });

    // ทายเลข: ทุกบทใน 6 เล่มที่เลขเป็นจำนวนเต็ม อาหรับสั้น (อ่านง่าย) — ไม่ต้องมีคำแปล (แสดงคำแปลถ้ามี)
    const maxes = await q(`select collection, max(cast(hadith_no as integer)) mx from hadiths where collection in (${COLL.map(() => "?").join(",")}) group by collection`, COLL);
    const mx = new Map(maxes.map((r) => [r.collection as string, r.mx as number]));
    const nums = await q(`select h.id hadith_id, h.collection, h.hadith_no, h.ref_label, h.text_ar, coalesce(h.matn_ar, h.text_ar) shown, t.text from hadiths h
        left join ${L}translations t on t.hadith_id = h.id and t.lang = ? and t.is_primary = 1
        where h.collection in (${COLL.map(() => "?").join(",")}) and h.hadith_no glob '[0-9]*' and h.hadith_no not like '%.%'
          and coalesce(h.grade,'unknown') not in ('daif','mawdu') and h.word_count between 8 and 45`, [localLang, ...COLL]);
    const numbers = nums.map((r) => ({ hadithId: r.hadith_id, text: r.text ?? null, textAr: r.shown, collection: r.collection, collectionName: cname.get(r.collection)!,
      no: Number(r.hadith_no), maxNo: mx.get(r.collection) ?? Number(r.hadith_no), refLabel: r.ref_label }));
    return { topics: topicRows, collections, numbers, allTopics: [...good].map((id) => ({ id, name: name.get(id)! })), allCollections: colls.map((c) => ({ id: c.id, name: cname.get(c.id)! })) };
  }

  /** ภาพต่อภาพ + หะดีษที่ผูกไว้ (แสดงหลังต่อสำเร็จ) */
  async function puzzles(): Promise<Array<{ id: number; key: string; titleTh: string; titleEn: string; grid: number; hadithId: number | null }>> {
    return (await q(`select id, image_key, title_th, title_en, grid, hadith_id from puzzles order by sort, id`))
      .map((r) => ({ id: r.id, key: r.image_key, titleTh: r.title_th, titleEn: r.title_en, grid: r.grid, hadithId: r.hadith_id }));
  }

  return { books, sections, sectionHadith, getHadith, motto, dailySet, random, moods, byMood, pickForMood, quizPool, puzzles, lang: localLang };
}

function safeJson(s: string | null): string[] { try { const v = JSON.parse(s ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; } }
export function hashString(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
