// เปิด/สร้าง data/master.sqlite + ใช้ migration ของ schema สาธารณะ
import { Database } from "bun:sqlite";
import { readdirSync, readFileSync } from "node:fs";

export const MASTER = new URL("../../data/master.sqlite", import.meta.url).pathname;
const MIG = new URL("../../packages/db/migrations-public/", import.meta.url).pathname;

export function openMaster(fresh = false): Database {
  if (fresh) { try { require("node:fs").rmSync(MASTER); } catch {} }
  const db = new Database(MASTER, { create: true });
  db.exec("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;");
  const has = db.query("select name from sqlite_master where type='table' and name='hadiths'").get();
  if (!has) for (const f of readdirSync(MIG).filter((f) => f.endsWith(".sql")).sort())
    for (const stmt of readFileSync(MIG + f, "utf8").split("--> statement-breakpoint")) if (stmt.trim()) db.exec(stmt);
  return db;
}
