// ข้อมูลสาธารณะ (กลุ่ม A ใน docs/DATA_MODEL.md) — อยู่ใน data/master.sqlite (source of truth บนเครื่อง dev)
// แล้ว build เป็น bundle SQLite ฝังในแอป/เว็บอ่านตอน build · ไม่มี write path จากผู้ใช้
// ต้นฉบับหะดีษ immutable: แก้ได้เฉพาะผ่าน scripts/import-* (re-import จากแหล่งที่อนุมัติ)
import { sqliteTable, text, integer, real, index, uniqueIndex, primaryKey } from "drizzle-orm/sqlite-core";

/** แหล่งข้อมูลทุกแหล่งที่ใช้ — ทุกแถวในตารางอื่นอ้าง source_id มาที่นี่ (เครดิต/license/เวอร์ชัน) */
export const sources = sqliteTable("sources", {
  id: text("id").primaryKey(),                 // เช่น "fawazahmed0", "hadeethenc", "open-hadith-data"
  name: text("name").notNull(),
  url: text("url").notNull(),
  license: text("license").notNull(),          // ข้อความย่อ + ลิงก์
  attribution: text("attribution").notNull(),  // ข้อความเครดิตที่ต้องแสดง
  version: text("version"),                    // เวอร์ชัน/วันที่ดึง (HadeethEnc บังคับเก็บ)
  approvedBy: text("approved_by"),             // ใครอนุมัติ (SOURCES.md)
  fetchedAt: integer("fetched_at").notNull(),
});

export const collections = sqliteTable("collections", {
  id: text("id").primaryKey(),                 // bukhari | muslim | abudawud | tirmidhi | nasai | ibnmajah | hadeethenc
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en").notNull(),
  nameTh: text("name_th").notNull(),
  sort: integer("sort").notNull(),
  defaultGrade: text("default_grade"),         // "sahih" สำหรับ bukhari/muslim (ธรรมเนียมของคัมภีร์)
  // ผู้รวบรวม (ใช้แสดงเกรด "compilation" เช่น "เศาะฮีห์ — อิมามอัล-บุคอรีย์ (Imam al-Bukhari)")
  compilerTitleTh: text("compiler_title_th"), compilerTitleEn: text("compiler_title_en"),
  compilerTh: text("compiler_th"), compilerEn: text("compiler_en"), compilerAr: text("compiler_ar"),
});

/** ผู้ให้เกรด — ชื่อภาษาท้องถิ่น + อังกฤษ + อาหรับ (data/seed/graders.json) */
export const graders = sqliteTable("graders", {
  id: text("id").primaryKey(),                 // ตรงกับ hadith_grades.grader
  titleTh: text("title_th"), titleEn: text("title_en"),
  nameTh: text("name_th").notNull(), nameEn: text("name_en").notNull(), nameAr: text("name_ar"),
});

/** เล่มย่อย (book) ของแต่ละคัมภีร์ — เลขเล่ม + ชื่ออังกฤษตามต้นฉบับ (fawazahmed0) · ยังไม่มีชื่อไทย (ห้ามแต่งเอง) */
export const bookSections = sqliteTable("book_sections", {
  collection: text("collection").notNull().references(() => collections.id),
  bookNo: integer("book_no").notNull(),
  nameEn: text("name_en").notNull(),
  total: integer("total").notNull(),           // จำนวนหะดีษของเล่มย่อยนี้ในแหล่งข้อมูล
}, (t) => [primaryKey({ columns: [t.collection, t.bookNo] })]);

export const hadiths = sqliteTable("hadiths", {
  id: integer("id").primaryKey(),              // คงที่ข้าม bundle — ห้าม reassign (คำนวณจาก collection + เลข)
  collection: text("collection").notNull().references(() => collections.id),
  hadithNo: text("hadith_no"),                 // เลขมาตรฐาน (ตรงกับ sunnah.com) เป็นข้อความเพราะมี "402.2" · null = บทจาก HadeethEnc ที่จับคู่เลขไม่ได้
  altNo: text("alt_no"),                       // เลขระบบรอง เช่น Muslim (Abdul Baqi) "1236.01"
  bookNo: integer("book_no"),                  // เลขกิตาบ (in-book reference)
  inBookNo: text("in_book_no"),
  refLabel: text("ref_label").notNull(),       // "Sahih al-Bukhari 1" / หรือ attribution ของ HadeethEnc
  textAr: text("text_ar").notNull(),           // อาหรับมีสระ (ต้นฉบับ)
  textArPlain: text("text_ar_plain").notNull(),// ตัดสระ/ปรับอักษร — สำหรับค้นหาและจับคู่
  matnAr: text("matn_ar"),                     // เฉพาะตัวบท (ถ้าแยกได้)
  grade: text("grade"),                        // ค่าแสดงเดี่ยว: sahih|hasan|daif|mawdu|mixed|unknown (ดู hadith_grades)
  sourceId: text("source_id").notNull().references(() => sources.id),
  wordCount: integer("word_count").notNull().default(0),
  isShort: integer("is_short", { mode: "boolean" }).notNull().default(false),
  bundleVersion: integer("bundle_version").notNull().default(1),
}, (t) => [
  uniqueIndex("hadiths_coll_no_uq").on(t.collection, t.hadithNo),
  index("hadiths_short_idx").on(t.isShort, t.grade),
]);

export const hadithGrades = sqliteTable("hadith_grades", {
  hadithId: integer("hadith_id").notNull().references(() => hadiths.id),
  grader: text("grader").notNull(),            // "Al-Albani" … หรือ "compilation" (ธรรมเนียมของคัมภีร์)
  grade: text("grade").notNull(),              // สตริงเดิมจากต้นทาง ห้ามแก้
  gradeNorm: text("grade_norm").notNull(),     // sahih|hasan|daif|mawdu|unknown (ตาม core/grades.ts)
  sourceId: text("source_id").notNull().references(() => sources.id),
}, (t) => [primaryKey({ columns: [t.hadithId, t.grader] })]);

export const translations = sqliteTable("translations", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  hadithId: integer("hadith_id").notNull().references(() => hadiths.id),
  lang: text("lang").notNull(),                // en th vi zh km my ja ms id …
  title: text("title"),                        // หัวข้อสั้น (HadeethEnc มี)
  text: text("text").notNull(),
  sourceType: text("source_type", { enum: ["book", "scholar", "user", "api", "ai"] }).notNull(),
  sourceId: text("source_id").notNull().references(() => sources.id),
  sourceRef: text("source_ref"),               // id ต้นทาง เช่น hadeethenc:2962
  attributionText: text("attribution_text"),   // "บันทึกโดย อัล-บุคอรีย์ และมุสลิม" — ห้ามแก้
  gradeText: text("grade_text"),               // เกรดตามที่แหล่งแปลระบุ (ภาษานั้น)
  status: text("status", { enum: ["draft", "source_approved", "community", "verified"] }).notNull(),
  disclaimerLevel: text("disclaimer_level", { enum: ["none", "soft", "strong"] }).notNull(),
  isPrimary: integer("is_primary", { mode: "boolean" }).notNull().default(true),
  bundleVersion: integer("bundle_version").notNull().default(1),
}, (t) => [
  index("translations_hadith_lang_idx").on(t.hadithId, t.lang),
  uniqueIndex("translations_src_uq").on(t.sourceRef, t.lang),
]);

export const explanations = sqliteTable("explanations", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  hadithId: integer("hadith_id").notNull().references(() => hadiths.id),
  lang: text("lang").notNull(),
  text: text("text").notNull(),
  hints: text("hints"),                        // JSON array ของข้อคิด (HadeethEnc "hints")
  scholar: text("scholar").notNull(),          // ผู้รู้/คณะผู้จัดทำ
  work: text("work").notNull(),
  refPage: text("ref_page").notNull(),
  sourceType: text("source_type", { enum: ["book", "scholar_site", "translation"] }).notNull(),
  sourceId: text("source_id").notNull().references(() => sources.id),
  status: text("status", { enum: ["draft", "source_approved", "reviewed", "verified"] }).notNull(),
  bundleVersion: integer("bundle_version").notNull().default(1),
}, (t) => [index("explanations_hadith_lang_idx").on(t.hadithId, t.lang)]);

/** การจับคู่บทของ HadeethEnc กับเลขหะดีษ 6 เล่ม — เก็บหลักฐานเพื่อให้ตรวจย้อนได้ */
export const hadithLinks = sqliteTable("hadith_links", {
  hadithId: integer("hadith_id").notNull().references(() => hadiths.id),     // บทที่ใช้แสดง (ชั้น A ถ้าจับคู่ได้)
  sourceRef: text("source_ref").notNull(),                                   // hadeethenc:2962
  matchedHadithId: integer("matched_hadith_id"),                             // บทอื่นที่ตรงด้วย (เช่น muslim คู่กับ bukhari)
  score: real("score").notNull(),                                            // 0-1
  method: text("method").notNull(),                                          // shingle6
}, (t) => [index("links_src_idx").on(t.sourceRef)]);

export const topics = sqliteTable("topics", {
  id: integer("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  parentId: integer("parent_id"),
  nameEn: text("name_en").notNull(),
  nameTh: text("name_th"),
  nameAr: text("name_ar"),
  isUniversal: integer("is_universal", { mode: "boolean" }).notNull().default(false),
  sourceId: text("source_id").notNull().references(() => sources.id),
  sort: integer("sort").notNull().default(0),
});
export const hadithTopics = sqliteTable("hadith_topics", {
  hadithId: integer("hadith_id").notNull().references(() => hadiths.id),
  topicId: integer("topic_id").notNull().references(() => topics.id),
  weight: real("weight").notNull().default(1),
}, (t) => [primaryKey({ columns: [t.hadithId, t.topicId] }), index("ht_topic_idx").on(t.topicId)]);

export const moods = sqliteTable("moods", {
  id: integer("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  emoji: text("emoji").notNull(),
  nameEn: text("name_en").notNull(),
  nameTh: text("name_th").notNull(),
  comfortTh: text("comfort_th"),               // ข้อความปลอบใจสั้นๆ ก่อนแสดงหะดีษ (data/seed/moods.json)
  comfortEn: text("comfort_en"),
  sort: integer("sort").notNull(),
});
export const moodTopics = sqliteTable("mood_topics", {
  moodId: integer("mood_id").notNull().references(() => moods.id),
  topicId: integer("topic_id").notNull().references(() => topics.id),
  weight: real("weight").notNull().default(1),
}, (t) => [primaryKey({ columns: [t.moodId, t.topicId] })]);

/** หะดีษที่ "เหมาะ" กับอารมณ์ × เจตนา (cool/comfort/rise/hope/…) — สร้างโดย tools/embed/rank-moods.ts จากโมเดลความหมาย
 *  AI ใช้จัดอันดับ/เลือกเท่านั้น ไม่ได้เขียนเนื้อหา (D-017) · rank 1 = เหมาะที่สุด */
export const moodPicks = sqliteTable("mood_picks", {
  moodId: integer("mood_id").notNull().references(() => moods.id),
  intent: text("intent").notNull(),
  intentNo: integer("intent_no").notNull(),     // ลำดับที่ส่ง (1 = เจตนาแรกของอารมณ์นั้น)
  intentLabelTh: text("intent_label_th").notNull(),
  hadithId: integer("hadith_id").notNull().references(() => hadiths.id),
  rank: integer("rank").notNull(),
  score: real("score").notNull(),
  source: text("source").notNull(),            // "owner" | "claude-seed" | "model"
}, (t) => [primaryKey({ columns: [t.moodId, t.intent, t.hadithId] }), index("mood_picks_rank_idx").on(t.moodId, t.intent, t.rank)]);

export const vocab = sqliteTable("vocab", {
  id: integer("id").primaryKey(),
  wordAr: text("word_ar").notNull(),
  wordEn: text("word_en"),
  rootAr: text("root_ar"),
  translit: text("translit"),
  pos: text("pos"),
  isStarter: integer("is_starter", { mode: "boolean" }).notNull().default(false),
});
export const vocabMeanings = sqliteTable("vocab_meanings", {
  vocabId: integer("vocab_id").notNull().references(() => vocab.id),
  lang: text("lang").notNull(),
  meaning: text("meaning").notNull(),
}, (t) => [primaryKey({ columns: [t.vocabId, t.lang] })]);
export const hadithVocab = sqliteTable("hadith_vocab", {
  hadithId: integer("hadith_id").notNull().references(() => hadiths.id),
  vocabId: integer("vocab_id").notNull().references(() => vocab.id),
  posAr: integer("pos_ar"),
  posEn: integer("pos_en"),
}, (t) => [primaryKey({ columns: [t.hadithId, t.vocabId] })]);

export const puzzles = sqliteTable("puzzles", {
  id: integer("id").primaryKey(),
  imageKey: text("image_key").notNull(),
  grid: integer("grid").notNull().default(3),
  titleEn: text("title_en").notNull(),
  titleTh: text("title_th").notNull(),
  hadithId: integer("hadith_id").references(() => hadiths.id),
  topicId: integer("topic_id").references(() => topics.id),
  ageGroup: text("age_group").notNull().default("kids"),
  sort: integer("sort").notNull().default(0),
});

export const bundleMeta = sqliteTable("bundle_meta", {
  version: integer("version").primaryKey(),
  builtAt: integer("built_at").notNull(),
  counts: text("counts").notNull(),            // JSON
});
