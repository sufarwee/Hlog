// ข้อมูลผู้ใช้ "ในเครื่อง" (user.db) — bookmark/โฟลเดอร์/บัตรทบทวน/เวลาแจ้งเตือน/คะแนนเกม/เหตุการณ์
// ใช้ได้โดยไม่ login · ทุกแถวมี id deterministic + updated_at + deleted_at + dirty ให้ sync ขึ้น D1 ทีหลัง (docs/design/sync.md)
import { syncIds } from "./sync";
import { newCard, review, dueCards, type SrsAnswer, type SrsState } from "./srs";
import { normalizeSlots, type Slot, type SlotLabel } from "./notify";
import { makeUuid } from "./words";
import { award, type PointReason, type Today } from "./points";

export interface Exec {
  all(sql: string, params?: unknown[]): Promise<any[]>;
  run(sql: string, params?: unknown[]): Promise<void>;
}

export const USER_SCHEMA = `
CREATE TABLE IF NOT EXISTS folders (id TEXT PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL, sort INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL, deleted_at INTEGER, dirty INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS bookmarks (id TEXT PRIMARY KEY, hadith_id INTEGER NOT NULL, folder_id TEXT, note TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER, dirty INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS cards (id TEXT PRIMARY KEY, hadith_id INTEGER NOT NULL, srs_due INTEGER NOT NULL, srs_interval INTEGER NOT NULL DEFAULT 0, srs_ease REAL NOT NULL DEFAULT 2.5, srs_reps INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER, dirty INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS slots (id TEXT PRIMARY KEY, slot_no INTEGER NOT NULL, time_local TEXT NOT NULL, label TEXT NOT NULL, enabled INTEGER NOT NULL DEFAULT 1, updated_at INTEGER NOT NULL, deleted_at INTEGER, dirty INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS progress (id TEXT PRIMARY KEY, game TEXT NOT NULL, level_id TEXT NOT NULL, score INTEGER NOT NULL DEFAULT 0, best INTEGER NOT NULL DEFAULT 0, stars INTEGER NOT NULL DEFAULT 0, plays INTEGER NOT NULL DEFAULT 0, completed_at INTEGER, updated_at INTEGER NOT NULL, deleted_at INTEGER, dirty INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS highlights (id TEXT PRIMARY KEY, hadith_id INTEGER NOT NULL, lang TEXT NOT NULL, w_from INTEGER NOT NULL, w_to INTEGER NOT NULL, quote TEXT NOT NULL, note TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER, dirty INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS reels (id TEXT PRIMARY KEY, hadith_id INTEGER NOT NULL, slide INTEGER NOT NULL, lang TEXT NOT NULL, text TEXT NOT NULL, note TEXT, drawing TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER, dirty INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS points (id TEXT PRIMARY KEY, day INTEGER NOT NULL, reason TEXT NOT NULL, ref TEXT NOT NULL, delta INTEGER NOT NULL, created_at INTEGER NOT NULL, dirty INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, type TEXT NOT NULL, ref_id TEXT, meta TEXT, at INTEGER NOT NULL, dirty INTEGER NOT NULL DEFAULT 1);
`;
/** ประเภทเหตุการณ์ที่ "มีค่า" — นับเพื่อเชิญ login แบบเบา (shouldPromptLogin) */
export const VALUABLE_EVENTS = ["bookmark", "card_add", "quiz_done", "puzzle_done", "card_review"] as const;

export interface BookmarkRow { id: string; hadithId: number; folderId: string | null; note: string | null; createdAt: number; updatedAt: number }
/** ข้อความที่ผู้ใช้เลือกในหน้าอ่าน (ไฮไลต์) + โน้ตส่วนตัวถ้ามี · ตำแหน่งนับเป็น "ลำดับคำ" ในคำแปลภาษา lang */
export interface HighlightRow { id: string; hadithId: number; lang: string; from: number; to: number; quote: string; note: string | null; createdAt: number; updatedAt: number }
/** "Reels ของฉัน": สไลด์ (วลี) ที่ผู้ใช้เก็บไว้ + โน้ต + ลายเส้นวาด (JSON เส้นพิกัด 0-1) · id = r<hadithId>:<slide> ไม่ซ้ำ */
export interface ReelRow { id: string; hadithId: number; slide: number; lang: string; text: string; note: string | null; drawing: string | null; createdAt: number; updatedAt: number }
export interface CardRow extends SrsState { id: string; hadithId: number }
export interface ProgressRow { id: string; game: string; levelId: string; score: number; best: number; stars: number; plays: number }

export async function createUserData(db: Exec, opts: { now?: () => number; uuid?: () => string } = {}) {
  const now = opts.now ?? Date.now, uuid = opts.uuid ?? makeUuid;
  for (const stmt of USER_SCHEMA.split(";").map((s) => s.trim()).filter(Boolean)) await db.run(stmt);

  // ---------- เหตุการณ์ ----------
  async function event(type: string, refId?: string | number | null, meta?: unknown) {
    await db.run("INSERT INTO events (id,type,ref_id,meta,at) VALUES (?,?,?,?,?)", [uuid(), type, refId == null ? null : String(refId), meta == null ? null : JSON.stringify(meta).slice(0, 2000), now()]);
  }
  async function valuableActions(): Promise<number> {
    const rows = await db.all(`SELECT COUNT(*) n FROM events WHERE type IN (${VALUABLE_EVENTS.map(() => "?").join(",")})`, [...VALUABLE_EVENTS]);
    return rows[0]?.n ?? 0;
  }

  // ---------- bookmark ----------
  const bm = (r: any): BookmarkRow => ({ id: r.id, hadithId: r.hadith_id, folderId: r.folder_id, note: r.note, createdAt: r.created_at, updatedAt: r.updated_at });
  async function isBookmarked(hadithId: number) {
    return (await db.all("SELECT 1 x FROM bookmarks WHERE id = ? AND deleted_at IS NULL", [syncIds.bookmark(hadithId)])).length > 0;
  }
  /** สลับ bookmark — ลบเป็น soft delete (tombstone) เพื่อให้เครื่องอื่นรู้ · คืนสถานะใหม่ */
  async function toggleBookmark(hadithId: number): Promise<boolean> {
    const id = syncIds.bookmark(hadithId), t = now();
    const cur = (await db.all("SELECT deleted_at FROM bookmarks WHERE id = ?", [id]))[0];
    if (!cur) { await db.run("INSERT INTO bookmarks (id,hadith_id,created_at,updated_at) VALUES (?,?,?,?)", [id, hadithId, t, t]); await event("bookmark", hadithId); return true; }
    if (cur.deleted_at == null) { await db.run("UPDATE bookmarks SET deleted_at = ?, updated_at = ?, dirty = 1 WHERE id = ?", [t, t, id]); return false; }
    await db.run("UPDATE bookmarks SET deleted_at = NULL, updated_at = ?, dirty = 1 WHERE id = ?", [t, id]); await event("bookmark", hadithId); return true;
  }
  async function listBookmarks(folderId?: string | null): Promise<BookmarkRow[]> {
    const where = folderId === undefined ? "" : folderId === null ? "AND folder_id IS NULL" : "AND folder_id = ?";
    return (await db.all(`SELECT * FROM bookmarks WHERE deleted_at IS NULL ${where} ORDER BY updated_at DESC`, folderId ? [folderId] : [])).map(bm);
  }
  async function setNote(hadithId: number, note: string) {
    await db.run("UPDATE bookmarks SET note = ?, updated_at = ?, dirty = 1 WHERE id = ?", [note.slice(0, 2000) || null, now(), syncIds.bookmark(hadithId)]);
  }
  async function moveBookmark(hadithId: number, folderId: string | null) {
    await db.run("UPDATE bookmarks SET folder_id = ?, updated_at = ?, dirty = 1 WHERE id = ?", [folderId, now(), syncIds.bookmark(hadithId)]);
  }

  // ---------- โฟลเดอร์ ----------
  async function createFolder(name: string, kind: "hadith" | "vocab" = "hadith") {
    const id = uuid(), t = now();
    await db.run("INSERT INTO folders (id,name,kind,sort,updated_at) VALUES (?,?,?,?,?)", [id, name.trim().slice(0, 80), kind, t, t]); return id;
  }
  const listFolders = async () => (await db.all("SELECT id,name,kind FROM folders WHERE deleted_at IS NULL ORDER BY sort"));
  async function deleteFolder(id: string) {
    const t = now();   // บุ๊กมาร์กในโฟลเดอร์ย้ายออกมาไม่ลบ (ไม่ทำข้อมูลผู้ใช้หาย)
    await db.run("UPDATE bookmarks SET folder_id = NULL, updated_at = ?, dirty = 1 WHERE folder_id = ?", [t, id]);
    await db.run("UPDATE folders SET deleted_at = ?, updated_at = ?, dirty = 1 WHERE id = ?", [t, t, id]);
  }

  // ---------- ไฮไลต์ + โน้ต (เลือกข้อความแบบ Kindle) ----------
  const hl = (r: any): HighlightRow => ({ id: r.id, hadithId: r.hadith_id, lang: r.lang, from: r.w_from, to: r.w_to, quote: r.quote, note: r.note, createdAt: r.created_at, updatedAt: r.updated_at });
  async function addHighlight(hadithId: number, lang: string, from: number, to: number, quote: string, note?: string | null) {
    const id = uuid(), t = now(), a = Math.min(from, to), b = Math.max(from, to);
    await db.run("INSERT INTO highlights (id,hadith_id,lang,w_from,w_to,quote,note,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)",
      [id, hadithId, lang, a, b, quote.slice(0, 1000), note?.trim() ? note.trim().slice(0, 2000) : null, t, t]);
    await event("highlight", hadithId, { lang }); return id;
  }
  const listHighlights = async (hadithId: number, lang?: string): Promise<HighlightRow[]> =>
    (await db.all(`SELECT * FROM highlights WHERE hadith_id = ? AND deleted_at IS NULL ${lang ? "AND lang = ?" : ""} ORDER BY w_from`, lang ? [hadithId, lang] : [hadithId])).map(hl);
  const listAllHighlights = async (): Promise<HighlightRow[]> => (await db.all("SELECT * FROM highlights WHERE deleted_at IS NULL ORDER BY updated_at DESC")).map(hl);
  async function setHighlightNote(id: string, note: string) {
    await db.run("UPDATE highlights SET note = ?, updated_at = ?, dirty = 1 WHERE id = ?", [note.trim().slice(0, 2000) || null, now(), id]);
  }
  async function removeHighlight(id: string) { const t = now(); await db.run("UPDATE highlights SET deleted_at = ?, updated_at = ?, dirty = 1 WHERE id = ?", [t, t, id]); }

  // ---------- Reels ของฉัน ----------
  const reel = (r: any): ReelRow => ({ id: r.id, hadithId: r.hadith_id, slide: r.slide, lang: r.lang, text: r.text, note: r.note, drawing: r.drawing, createdAt: r.created_at, updatedAt: r.updated_at });
  const reelId = (hadithId: number, slide: number) => `r${hadithId}:${slide}`;
  async function saveReel(hadithId: number, slide: number, lang: string, text: string, patch: { note?: string | null; drawing?: string | null } = {}) {
    const id = reelId(hadithId, slide), t = now();
    const cur = (await db.all("SELECT note, drawing FROM reels WHERE id = ?", [id]))[0];
    const note = patch.note !== undefined ? (patch.note?.trim() ? patch.note.trim().slice(0, 2000) : null) : cur?.note ?? null;
    const drawing = patch.drawing !== undefined ? (patch.drawing && patch.drawing.length <= 200_000 ? patch.drawing : null) : cur?.drawing ?? null;   // กันไฟล์ลายเส้นใหญ่เกิน
    await db.run(`INSERT INTO reels (id,hadith_id,slide,lang,text,note,drawing,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET lang=excluded.lang, text=excluded.text, note=excluded.note, drawing=excluded.drawing, deleted_at=NULL, updated_at=excluded.updated_at, dirty=1`,
      [id, hadithId, slide, lang, text.slice(0, 600), note, drawing, t, t]);
    if (!cur) await event("reel_save", hadithId, { slide });
    return id;
  }
  const getReel = async (hadithId: number, slide: number): Promise<ReelRow | null> => { const r = (await db.all("SELECT * FROM reels WHERE id = ? AND deleted_at IS NULL", [reelId(hadithId, slide)]))[0]; return r ? reel(r) : null; };
  const listReels = async (): Promise<ReelRow[]> => (await db.all("SELECT * FROM reels WHERE deleted_at IS NULL ORDER BY updated_at DESC")).map(reel);
  async function removeReel(hadithId: number, slide: number) { const t = now(); await db.run("UPDATE reels SET deleted_at = ?, updated_at = ?, dirty = 1 WHERE id = ?", [t, t, reelId(hadithId, slide)]); }

  // ---------- แต้มสะสม (กติกา+เพดานรายวันใน core/points.ts) ----------
  async function todayPoints(day: number): Promise<Today> {
    const rows = await db.all("SELECT reason, SUM(delta) s FROM points WHERE day = ? GROUP BY reason", [day]);
    const byReason: Today["byReason"] = {}; let total = 0;
    for (const r of rows) { byReason[r.reason as PointReason] = r.s; total += r.s; }
    return { total, byReason };
  }
  /** ให้แต้ม: ref = เนื้อหาที่ทำ (เช่น รหัสภาพ/หะดีษ) · กิจกรรมแบบ unique ได้ครั้งเดียวต่อ (กิจกรรม+ref)/วัน · คืนแต้มที่ได้จริง (0 = เต็มเพดานหรือทำซ้ำ) */
  async function addPoints(reason: PointReason, ref: string, day: number, stars = 0): Promise<number> {
    const id = `p${day}:${reason}:${ref}`;
    if ((await db.all("SELECT 1 x FROM points WHERE id = ?", [id])).length) return 0;       // ทำซ้ำวันเดียวกัน
    const got = award(reason, await todayPoints(day), stars);
    if (got <= 0) return 0;
    await db.run("INSERT INTO points (id,day,reason,ref,delta,created_at) VALUES (?,?,?,?,?,?)", [reason === "quiz" ? `${id}:${uuid()}` : id, day, reason, ref, got, now()]);
    await event("points", reason, { got });
    return got;
  }
  const pointsTotal = async (): Promise<number> => (await db.all("SELECT COALESCE(SUM(delta),0) s FROM points"))[0].s as number;

  // ---------- บัตรทบทวนหะดีษ (SRS) ----------
  const card = (r: any): CardRow => ({ id: r.id, hadithId: r.hadith_id, interval: r.srs_interval, ease: r.srs_ease, reps: r.srs_reps, due: r.srs_due });
  async function addCard(hadithId: number, today: number) {
    const id = syncIds.vault(hadithId).replace(/^v/, "c"), t = now(), c = newCard(today);
    const cur = (await db.all("SELECT deleted_at FROM cards WHERE id = ?", [id]))[0];
    if (!cur) await db.run("INSERT INTO cards (id,hadith_id,srs_due,srs_interval,srs_ease,srs_reps,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)", [id, hadithId, c.due, c.interval, c.ease, c.reps, t, t]);
    else if (cur.deleted_at != null) await db.run("UPDATE cards SET deleted_at = NULL, srs_due = ?, updated_at = ?, dirty = 1 WHERE id = ?", [today, t, id]);
    else return false;
    await event("card_add", hadithId); return true;
  }
  const hasCard = async (hadithId: number) => (await db.all("SELECT 1 x FROM cards WHERE hadith_id = ? AND deleted_at IS NULL", [hadithId])).length > 0;
  const listCards = async (): Promise<CardRow[]> => (await db.all("SELECT * FROM cards WHERE deleted_at IS NULL")).map(card);
  async function dueToday(today: number, limit = 20) { return dueCards(await listCards(), today, limit); }
  async function reviewCard(hadithId: number, answer: SrsAnswer, today: number): Promise<SrsState | null> {
    const row = (await db.all("SELECT * FROM cards WHERE hadith_id = ? AND deleted_at IS NULL", [hadithId]))[0]; if (!row) return null;
    const next = review(card(row), answer, today);
    await db.run("UPDATE cards SET srs_due = ?, srs_interval = ?, srs_ease = ?, srs_reps = ?, updated_at = ?, dirty = 1 WHERE hadith_id = ?", [next.due, next.interval, next.ease, next.reps, now(), hadithId]);
    await event("card_review", hadithId, { answer }); return next;
  }
  async function removeCard(hadithId: number) { const t = now(); await db.run("UPDATE cards SET deleted_at = ?, updated_at = ?, dirty = 1 WHERE hadith_id = ?", [t, t, hadithId]); }

  // ---------- เวลาแจ้งเตือน ----------
  async function getSlots(): Promise<Slot[]> {
    return (await db.all("SELECT slot_no, time_local, label, enabled FROM slots WHERE deleted_at IS NULL ORDER BY slot_no")).map((r) => ({ slotNo: r.slot_no, timeLocal: r.time_local, label: r.label as SlotLabel, enabled: !!r.enabled }));
  }
  /** บันทึกทั้งชุด (ตรวจ/จัดเรียงด้วย normalizeSlots) · ช่องที่หายไป = soft delete */
  async function saveSlots(input: readonly Slot[]): Promise<Slot[]> {
    const slots = normalizeSlots(input), t = now();
    const had = await db.all("SELECT id FROM slots WHERE deleted_at IS NULL");
    const keep = new Set(slots.map((s) => syncIds.slot(s.slotNo)));
    for (const r of had) if (!keep.has(r.id)) await db.run("UPDATE slots SET deleted_at = ?, updated_at = ?, dirty = 1 WHERE id = ?", [t, t, r.id]);
    for (const s of slots) await db.run(
      "INSERT INTO slots (id,slot_no,time_local,label,enabled,updated_at) VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET time_local=excluded.time_local, label=excluded.label, enabled=excluded.enabled, deleted_at=NULL, updated_at=excluded.updated_at, dirty=1",
      [syncIds.slot(s.slotNo), s.slotNo, s.timeLocal, s.label, s.enabled ? 1 : 0, t]);
    return slots;
  }

  // ---------- คะแนนเกม ----------
  async function recordResult(game: "quiz" | "puzzle" | "flashcard" | "spotdiff", levelId: string, score: number, stars: number) {
    const id = syncIds.progress(game, levelId), t = now();
    await db.run(`INSERT INTO progress (id,game,level_id,score,best,stars,plays,completed_at,updated_at) VALUES (?,?,?,?,?,?,1,?,?)
      ON CONFLICT(id) DO UPDATE SET score=excluded.score, best=MAX(best, excluded.score), stars=MAX(stars, excluded.stars), plays=plays+1, completed_at=excluded.completed_at, updated_at=excluded.updated_at, deleted_at=NULL, dirty=1`,
      [id, game, levelId, score, score, stars, t, t]);
    await event(game === "quiz" ? "quiz_done" : game === "puzzle" ? "puzzle_done" : game === "spotdiff" ? "spotdiff_done" : "flashcard_done", levelId, { score, stars });
  }
  const getProgress = async (game?: string): Promise<ProgressRow[]> =>
    (await db.all(`SELECT * FROM progress WHERE deleted_at IS NULL ${game ? "AND game = ?" : ""}`, game ? [game] : [])).map((r) => ({ id: r.id, game: r.game, levelId: r.level_id, score: r.score, best: r.best, stars: r.stars, plays: r.plays }));

  // ---------- เตรียม sync (ใช้ตอนทำ client sync) ----------
  async function dirtyCount() {
    let n = 0; for (const t of ["folders", "bookmarks", "cards", "slots", "progress", "highlights", "reels", "points", "events"]) n += (await db.all(`SELECT COUNT(*) n FROM ${t} WHERE dirty = 1`))[0].n; return n;
  }

  return { event, valuableActions, isBookmarked, toggleBookmark, listBookmarks, setNote, moveBookmark, createFolder, listFolders, deleteFolder,
    addHighlight, listHighlights, listAllHighlights, setHighlightNote, removeHighlight, saveReel, getReel, listReels, removeReel, addPoints, todayPoints, pointsTotal, addCard, hasCard, listCards, dueToday, reviewCard, removeCard, getSlots, saveSlots, recordResult, getProgress, dirtyCount };
}
export type UserData = Awaited<ReturnType<typeof createUserData>>;
