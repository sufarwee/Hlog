// ข้อมูลผู้ใช้ของ Hlog (กลุ่ม B ใน docs/DATA_MODEL.md) — อยู่ D1 เข้าถึงผ่าน Hono /me/* เท่านั้น
// hadith_id / vocab_id อ้างถึงตารางสาธารณะใน bundle SQLite จึงไม่มี FK
//
// กติกา sync (docs/design/sync.md):
//  - PK = (user_id, id) → id ที่แอปสร้างไม่ชนข้ามผู้ใช้ ·  id เป็น "deterministic" (ดู core/sync.ts syncIds)
//    เพื่อให้สองเครื่องที่สร้างรายการเดียวกันได้ id เดียวกัน ไม่ต้องพึ่ง unique index
//  - updated_at = เวลาที่ฝั่งแอปแก้ (ใช้ตัดสิน last-write-wins)
//  - synced_at  = เวลาฝั่ง server ตอนรับเขียน (ใช้เป็น cursor ตอน pull — ไม่เชื่อนาฬิกาเครื่องผู้ใช้)
//  - deleted_at = soft delete (tombstone) เพื่อให้ลบแล้วเครื่องอื่นรู้
import { sqliteTable, text, integer, real, index, primaryKey } from "drizzle-orm/sqlite-core";
import { user } from "./auth";

const userId = () => text("user_id").notNull().references(() => user.id, { onDelete: "cascade" });
const ms = (name: string) => integer(name, { mode: "number" });   // epoch ms เก็บเป็นตัวเลขตรงๆ (ไม่แปลงเป็น Date)

export const profiles = sqliteTable("profiles", {
  userId: text("user_id").primaryKey().references(() => user.id, { onDelete: "cascade" }),
  displayName: text("display_name"),
  uiLang: text("ui_lang").notNull().default("th"),
  localLang: text("local_lang").notNull().default("th"),
  openMode: text("open_mode", { enum: ["random", "mood"] }).notNull().default("random"),
  theme: text("theme").notNull().default("system"),
  tz: text("tz"),
  lat: real("lat"),
  lng: real("lng"),
  updatedAt: ms("updated_at").notNull().default(0),
});

export const folders = sqliteTable("folders", {
  userId: userId(), id: text("id").notNull(),
  name: text("name").notNull(),
  kind: text("kind", { enum: ["hadith", "vocab"] }).notNull(),
  sort: integer("sort").notNull().default(0),
  updatedAt: ms("updated_at").notNull(), syncedAt: ms("synced_at").notNull(), deletedAt: ms("deleted_at"),
}, (t) => [primaryKey({ columns: [t.userId, t.id] }), index("folders_pull_idx").on(t.userId, t.syncedAt)]);

export const bookmarks = sqliteTable("bookmarks", {
  userId: userId(), id: text("id").notNull(),               // id = "h<hadithId>"
  hadithId: integer("hadith_id").notNull(),
  folderId: text("folder_id"),
  note: text("note"),
  createdAt: ms("created_at").notNull(),
  updatedAt: ms("updated_at").notNull(), syncedAt: ms("synced_at").notNull(), deletedAt: ms("deleted_at"),
}, (t) => [primaryKey({ columns: [t.userId, t.id] }), index("bookmarks_pull_idx").on(t.userId, t.syncedAt)]);

export const vault = sqliteTable("vault", {
  userId: userId(), id: text("id").notNull(),               // id = "v<vocabId>"
  vocabId: integer("vocab_id").notNull(),
  folderId: text("folder_id"),
  note: text("note"),
  srsDue: integer("srs_due").notNull(),                     // epoch days
  srsInterval: integer("srs_interval").notNull().default(0),
  srsEase: real("srs_ease").notNull().default(2.5),
  srsReps: integer("srs_reps").notNull().default(0),
  createdAt: ms("created_at").notNull(),
  updatedAt: ms("updated_at").notNull(), syncedAt: ms("synced_at").notNull(), deletedAt: ms("deleted_at"),
}, (t) => [primaryKey({ columns: [t.userId, t.id] }), index("vault_pull_idx").on(t.userId, t.syncedAt)]);

export const notifySlots = sqliteTable("notify_slots", {
  userId: userId(), id: text("id").notNull(),               // id = "s<slotNo>"
  slotNo: integer("slot_no").notNull(),                     // 1-5
  timeLocal: text("time_local").notNull(),                  // "HH:mm"
  label: text("label").notNull().default("custom"),         // fajr|dhuhr|asr|maghrib|isha|custom
  enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
  updatedAt: ms("updated_at").notNull(), syncedAt: ms("synced_at").notNull(), deletedAt: ms("deleted_at"),
}, (t) => [primaryKey({ columns: [t.userId, t.id] }), index("slots_pull_idx").on(t.userId, t.syncedAt)]);

export const gameProgress = sqliteTable("game_progress", {
  userId: userId(), id: text("id").notNull(),               // id = "<game>:<levelId>"
  game: text("game", { enum: ["quiz", "puzzle", "crossword"] }).notNull(),
  levelId: text("level_id").notNull(),
  score: integer("score").notNull().default(0),
  best: integer("best").notNull().default(0),
  completedAt: ms("completed_at"),
  updatedAt: ms("updated_at").notNull(), syncedAt: ms("synced_at").notNull(), deletedAt: ms("deleted_at"),
}, (t) => [primaryKey({ columns: [t.userId, t.id] }), index("progress_pull_idx").on(t.userId, t.syncedAt)]);

// append-only (push อย่างเดียว ไม่ pull) → เฟส 2 คำนวณ streak/XP/ต้นไม้ย้อนหลัง
export const userEvents = sqliteTable("user_events", {
  userId: userId(), id: text("id").notNull(),               // uuid จากแอป
  type: text("type").notNull(),
  refId: text("ref_id"),
  meta: text("meta"),                                       // JSON string
  at: ms("at").notNull(),
}, (t) => [primaryKey({ columns: [t.userId, t.id] }), index("events_user_at_idx").on(t.userId, t.at)]);
