// เวอร์ชันเว็บ (พรีวิว dev เท่านั้น — เว็บจริงของ Hlog คือ Astro): expo-sqlite บนเว็บยังไม่พร้อม จึงใช้ sql.js (wasm) โหลดจาก CDN
// ใช้ repo ชุดเดียวกับมือถือ → หน้าจอที่เห็นบนเว็บใช้ข้อมูลและคำสั่ง SQL จริงชุดเดียวกัน
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Asset } from "expo-asset";
import { createRepo, type LangLocation } from "@hlog/core";
import { useApp } from "@/state/app";
import { T } from "@/components/ui";

export const DATA_VERSION = 1;
const EMBEDDED_LANGS = ["en", "th"];
import { loadSqlJs } from "@/lib/sqljs.web";

type Repo = ReturnType<typeof createRepo>;
const RepoCtx = createContext<{ repo: Repo; langAvailable: boolean } | null>(null);

let dbPromise: Promise<any> | null = null;
function loadDb(): Promise<any> {
  dbPromise ??= (async () => {
    const SQL = await loadSqlJs();
    const asset = Asset.fromModule(require("../../assets/data/embedded-v1.db"));
    const buf = await (await fetch(asset.uri)).arrayBuffer();
    return new SQL.Database(new Uint8Array(buf));
  })();
  return dbPromise;
}

export function HadithProvider({ children }: { children: React.ReactNode }) {
  const { setup } = useApp();
  const [db, setDb] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { loadDb().then(setDb, (e) => setErr(String(e))); }, []);
  const value = useMemo(() => {
    if (!db) return null;
    const q = async (sql: string, params: unknown[] = []) => {
      const st = db.prepare(sql); st.bind(params as any[]); const rows: any[] = [];
      while (st.step()) rows.push(st.getAsObject()); st.free(); return rows;
    };
    const location: LangLocation = EMBEDDED_LANGS.includes(setup.localLang) ? "main" : null;
    return { repo: createRepo(q, { lang: setup.localLang, location }), langAvailable: location !== null };
  }, [db, setup.localLang]);
  if (err) return <T>โหลดข้อมูลไม่ได้: {err}</T>;
  if (!value) return null;
  return <RepoCtx.Provider value={value}>{children}</RepoCtx.Provider>;
}
export function useRepo() {
  const c = useContext(RepoCtx);
  if (!c) throw new Error("useRepo ต้องอยู่ใต้ HadithProvider");
  return c;
}
