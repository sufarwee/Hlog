// /me/* — ข้อมูลของผู้ใช้ที่ login แล้วเท่านั้น · D1 ไม่มี RLS → ทุก query ต้องมี user_id = session.user.id (ใช้ helper ด้านล่างเสมอ)
import { Hono } from "hono";
import { z } from "zod";
import { and, eq, gt, lt, lte, sql } from "drizzle-orm";
import {
  profiles, folders, bookmarks, vault, notifySlots, gameProgress, userEvents, user,
} from "@hlog/db";
import { syncIds, clampUpdatedAt, chunkByParams, SYNC_LIMITS, type SyncResponse } from "@hlog/core";
import { createAuth } from "./auth";
import { makeDb, type Env } from "./platform/cloudflare";

type Ctx = { Bindings: Env; Variables: { userId: string } };
export const me = new Hono<Ctx>();

// ---------- auth middleware ----------
me.use("*", async (c, next) => {
  const s = await createAuth(c.env).api.getSession({ headers: c.req.raw.headers });
  if (!s) return c.json({ error: "unauthorized" }, 401);
  c.set("userId", s.user.id);
  await next();
});

// ---------- profile ----------
const ProfileIn = z.object({
  displayName: z.string().max(80).nullable().optional(),
  uiLang: z.string().max(8).optional(),
  localLang: z.string().max(8).optional(),
  openMode: z.enum(["random", "mood"]).optional(),
  theme: z.string().max(16).optional(),
  tz: z.string().max(64).nullable().optional(),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
  updatedAt: z.number().int().nonnegative(),
});

me.get("/profile", async (c) => {
  const db = makeDb(c.env); const uid = c.get("userId");
  await db.insert(profiles).values({ userId: uid, updatedAt: 0 }).onConflictDoNothing();
  const [row] = await db.select().from(profiles).where(eq(profiles.userId, uid));
  return c.json(row);
});

me.put("/profile", async (c) => {
  const parsed = ProfileIn.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "invalid", issues: parsed.error.issues }, 400);
  const db = makeDb(c.env); const uid = c.get("userId");
  const { updatedAt, ...rest } = parsed.data;
  const at = clampUpdatedAt(updatedAt, Date.now());
  await db.insert(profiles).values({ userId: uid, updatedAt: 0 }).onConflictDoNothing();
  // last-write-wins: ถ้าของบน server ใหม่กว่า ไม่เขียนทับ
  await db.update(profiles).set({ ...rest, updatedAt: at })
    .where(and(eq(profiles.userId, uid), lte(profiles.updatedAt, at)));
  const [row] = await db.select().from(profiles).where(eq(profiles.userId, uid));
  return c.json(row);
});

// ---------- sync ----------
const Meta = { updatedAt: z.number().int().nonnegative(), deletedAt: z.number().int().nonnegative().nullable().optional() };
const Id = z.string().min(1).max(64);

const Schemas = {
  folders: z.object({ id: Id, name: z.string().min(1).max(80), kind: z.enum(["hadith", "vocab"]), sort: z.number().int().default(0), ...Meta }),
  bookmarks: z.object({ id: Id, hadithId: z.number().int().positive(), folderId: Id.nullable().optional(), note: z.string().max(2000).nullable().optional(), createdAt: z.number().int().nonnegative(), ...Meta }),
  vault: z.object({ id: Id, vocabId: z.number().int().positive(), folderId: Id.nullable().optional(), note: z.string().max(2000).nullable().optional(),
    srsDue: z.number().int(), srsInterval: z.number().int().min(0).default(0), srsEase: z.number().min(1.3).max(5).default(2.5), srsReps: z.number().int().min(0).default(0),
    createdAt: z.number().int().nonnegative(), ...Meta }),
  slots: z.object({ id: Id, slotNo: z.number().int().min(1).max(5), timeLocal: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    label: z.string().max(16).default("custom"), enabled: z.boolean().default(true), ...Meta }),
  progress: z.object({ id: Id, game: z.enum(["quiz", "puzzle", "crossword"]), levelId: z.string().min(1).max(64),
    score: z.number().int().min(0).default(0), best: z.number().int().min(0).default(0), completedAt: z.number().int().nonnegative().nullable().optional(), ...Meta }),
};
const EventIn = z.object({ id: Id, type: z.string().min(1).max(40), refId: z.string().max(64).nullable().optional(),
  meta: z.record(z.string(), z.unknown()).nullable().optional(), at: z.number().int().nonnegative() });

const SyncBody = z.object({
  since: z.number().int().nonnegative(),
  changes: z.object({
    folders: z.array(z.unknown()).optional(), bookmarks: z.array(z.unknown()).optional(), vault: z.array(z.unknown()).optional(),
    slots: z.array(z.unknown()).optional(), progress: z.array(z.unknown()).optional(), events: z.array(z.unknown()).optional(),
  }).default({}),
});

// id ที่ต้อง deterministic (ป้องกันแถวซ้ำโดยไม่ต้องมี unique index)
const expectedId: Partial<Record<keyof typeof Schemas, (r: any) => string>> = {
  bookmarks: (r) => syncIds.bookmark(r.hadithId),
  vault: (r) => syncIds.vault(r.vocabId),
  slots: (r) => syncIds.slot(r.slotNo),
  progress: (r) => syncIds.progress(r.game, r.levelId),
};

me.post("/sync", async (c) => {
  const body = SyncBody.safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "invalid", issues: body.error.issues }, 400);
  const { since, changes } = body.data;
  const total = (["folders", "bookmarks", "vault", "slots", "progress"] as const).reduce((n, k) => n + (changes[k]?.length ?? 0), 0);
  if (total > SYNC_LIMITS.maxChangesPerRequest || (changes.events?.length ?? 0) > SYNC_LIMITS.maxEventsPerRequest)
    return c.json({ error: "too_many_changes", max: SYNC_LIMITS }, 413);

  const db = makeDb(c.env); const uid = c.get("userId"); const now = Date.now();
  const rejected: SyncResponse["rejected"] = [];

  // เก็บแถวที่ผ่านการตรวจ แล้วเขียนเป็น batch เดียว (นับคำสั่ง D1 ให้น้อยที่สุด)
  const valid = <K extends keyof typeof Schemas>(k: K) => {
    const out: z.infer<(typeof Schemas)[K]>[] = [];
    for (const raw of changes[k] ?? []) {
      const r = Schemas[k].safeParse(raw);
      if (!r.success) { rejected.push({ table: k, id: String((raw as any)?.id ?? "?"), reason: "invalid" }); continue; }
      const want = expectedId[k]?.(r.data);
      if (want && want !== r.data.id) { rejected.push({ table: k, id: r.data.id, reason: "bad_id" }); continue; }
      out.push({ ...r.data, updatedAt: clampUpdatedAt(r.data.updatedAt, now) } as any);
    }
    return out;
  };
  const common = { userId: uid, syncedAt: now };
  const del = (r: { deletedAt?: number | null }) => r.deletedAt ?? null;
  const stmts: any[] = [];
  const upsert = (table: any, rows: any[], cols: number, setCols: string[]) => {
    for (const part of chunkByParams(rows, cols)) {
      stmts.push(db.insert(table).values(part).onConflictDoUpdate({
        target: [table.userId, table.id],
        set: Object.fromEntries(setCols.map((k) => [k, sql.raw(`excluded."${(table as any)[k].name}"`)])),
        setWhere: sql`excluded.updated_at >= ${table.updatedAt}`,   // LWW (userId อยู่ใน target แล้ว → แถวคนอื่นไม่ถูกแตะ)
      }));
    }
  };

  const f = valid("folders").map((r) => ({ ...common, id: r.id, name: r.name, kind: r.kind, sort: r.sort, updatedAt: r.updatedAt, deletedAt: del(r) }));
  const b = valid("bookmarks").map((r) => ({ ...common, id: r.id, hadithId: r.hadithId, folderId: r.folderId ?? null, note: r.note ?? null, createdAt: r.createdAt, updatedAt: r.updatedAt, deletedAt: del(r) }));
  const v = valid("vault").map((r) => ({ ...common, id: r.id, vocabId: r.vocabId, folderId: r.folderId ?? null, note: r.note ?? null, srsDue: r.srsDue, srsInterval: r.srsInterval, srsEase: r.srsEase, srsReps: r.srsReps, createdAt: r.createdAt, updatedAt: r.updatedAt, deletedAt: del(r) }));
  const s = valid("slots").map((r) => ({ ...common, id: r.id, slotNo: r.slotNo, timeLocal: r.timeLocal, label: r.label, enabled: r.enabled, updatedAt: r.updatedAt, deletedAt: del(r) }));
  const p = valid("progress").map((r) => ({ ...common, id: r.id, game: r.game, levelId: r.levelId, score: r.score, best: r.best, completedAt: r.completedAt ?? null, updatedAt: r.updatedAt, deletedAt: del(r) }));

  upsert(folders, f, 9, ["name", "kind", "sort", "updatedAt", "syncedAt", "deletedAt"]);
  upsert(bookmarks, b, 10, ["hadithId", "folderId", "note", "updatedAt", "syncedAt", "deletedAt"]);
  upsert(vault, v, 14, ["vocabId", "folderId", "note", "srsDue", "srsInterval", "srsEase", "srsReps", "updatedAt", "syncedAt", "deletedAt"]);
  upsert(notifySlots, s, 9, ["slotNo", "timeLocal", "label", "enabled", "updatedAt", "syncedAt", "deletedAt"]);
  upsert(gameProgress, p, 10, ["game", "levelId", "score", "best", "completedAt", "updatedAt", "syncedAt", "deletedAt"]);

  const ev: any[] = [];
  for (const raw of changes.events ?? []) {
    const r = EventIn.safeParse(raw);
    if (!r.success) { rejected.push({ table: "events", id: String((raw as any)?.id ?? "?"), reason: "invalid" }); continue; }
    ev.push({ userId: uid, id: r.data.id, type: r.data.type, refId: r.data.refId ?? null, meta: r.data.meta ? JSON.stringify(r.data.meta).slice(0, 2000) : null, at: Math.min(r.data.at, now + 60_000) });
  }
  for (const part of chunkByParams(ev, 6)) stmts.push(db.insert(userEvents).values(part).onConflictDoNothing());

  const pushed = stmts.length > 0;
  if (pushed) await db.batch(stmts as [any, ...any[]]);

  // ---------- pull ----------
  const lim = SYNC_LIMITS.maxPullPerTable;
  const pull = async (table: any) => {
    const rows = await db.select().from(table)
      // เมื่อเพิ่ง push: ตัดแถวที่เขียนใน request นี้ (synced_at = now) ออก ไม่ส่งกลับไปให้เครื่องเดิม
      // (ข้อจำกัดที่ยอมรับ: เครื่องอื่นของผู้ใช้เดียวกันที่เขียนในมิลลิวินาทีเดียวกันพอดีจะถูกข้ามหนึ่งรอบ  — เกิดได้ยากมาก แต่ไม่ใช่ศูนย์)
      .where(and(eq(table.userId, uid), gt(table.syncedAt, since), pushed ? lt(table.syncedAt, now) : lte(table.syncedAt, now)))
      .orderBy(table.syncedAt).limit(lim + 1);
    return { rows: rows.slice(0, lim) as any[], over: rows.length > lim };
  };
  const [pf, pb, pv, ps, pp] = await Promise.all([pull(folders), pull(bookmarks), pull(vault), pull(notifySlots), pull(gameProgress)]);
  const sets = { folders: pf, bookmarks: pb, vault: pv, slots: ps, progress: pp } as const;

  // ถ้าตารางไหนล้น ให้ cursor หยุดที่จุดสุดท้ายของตารางนั้น (ต่ำสุด) แล้วตัดแถวอื่นที่เกินออก → ไม่ข้ามข้อมูล
  const overs = Object.values(sets).filter((x) => x.over).map((x) => x.rows[x.rows.length - 1].syncedAt as number);
  const more = overs.length > 0;
  const limit = more ? Math.min(...overs) : Infinity;
  const out: SyncResponse["changes"] = {};
  let cursor = since;
  for (const [k, x] of Object.entries(sets)) {
    const rows = x.rows.filter((r) => r.syncedAt <= limit).map(({ userId: _u, ...r }) => r);
    if (rows.length) { (out as any)[k] = rows; cursor = Math.max(cursor, ...rows.map((r) => r.syncedAt)); }
  }
  if (!more && pushed) cursor = Math.max(cursor, now);   // ทุกอย่างก่อน now ถูกส่งกลับแล้ว → ไม่ต้อง echo แถวที่เพิ่งเขียน

  const res: SyncResponse = { cursor, more, changes: out, rejected };
  return c.json(res);
});

// ---------- ลบบัญชี (App Store / Google Play บังคับ) ----------
me.delete("/", async (c) => {
  const b = await c.req.json().catch(() => null);
  if (b?.confirm !== "DELETE") return c.json({ error: "confirm_required", hint: 'send {"confirm":"DELETE"}' }, 400);
  const db = makeDb(c.env); const uid = c.get("userId");
  await db.batch([
    db.delete(userEvents).where(eq(userEvents.userId, uid)),
    db.delete(gameProgress).where(eq(gameProgress.userId, uid)),
    db.delete(notifySlots).where(eq(notifySlots.userId, uid)),
    db.delete(vault).where(eq(vault.userId, uid)),
    db.delete(bookmarks).where(eq(bookmarks.userId, uid)),
    db.delete(folders).where(eq(folders.userId, uid)),
    db.delete(profiles).where(eq(profiles.userId, uid)),
    db.delete(user).where(eq(user.id, uid)),   // session/account ลบตาม (ON DELETE CASCADE)
  ]);
  return c.json({ deleted: true });
});
