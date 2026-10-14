// เปิด DB หะดีษในเครื่อง (embedded.db ฝังมากับแอป) แล้วให้ repo ผ่าน context
// เปลี่ยนเวอร์ชันข้อมูล = เปลี่ยนชื่อไฟล์ (embedded-vN.db) → SQLiteProvider นำเข้าไฟล์ใหม่ให้เอง
import React, { createContext, useContext, useMemo } from "react";
import { SQLiteProvider, useSQLiteContext } from "expo-sqlite";
import { createRepo, type LangLocation } from "@hlog/core";
import { useApp } from "@/state/app";

export const DATA_VERSION = 1;
const EMBEDDED_LANGS = ["en", "th"];   // ภาษาที่อยู่ใน embedded.db แล้ว (ภาษาอื่น: ดาวน์โหลด pack — ยังไม่ทำ ดู ACTIVE_TASKS)

type Repo = ReturnType<typeof createRepo>;
const RepoCtx = createContext<{ repo: Repo; langAvailable: boolean } | null>(null);

function RepoBridge({ children }: { children: React.ReactNode }) {
  const db = useSQLiteContext();
  const { setup } = useApp();
  const value = useMemo(() => {
    const location: LangLocation = EMBEDDED_LANGS.includes(setup.localLang) ? "main" : null;
    return {
      repo: createRepo((sql, params = []) => db.getAllAsync(sql, params as any[]), { lang: setup.localLang, location }),
      langAvailable: location !== null,
    };
  }, [db, setup.localLang]);
  return <RepoCtx.Provider value={value}>{children}</RepoCtx.Provider>;
}

export function HadithProvider({ children }: { children: React.ReactNode }) {
  return (
    <SQLiteProvider
      databaseName={`hlog-embedded-v${DATA_VERSION}.db`}
      assetSource={{ assetId: require("../../assets/data/embedded-v1.db") }}
      options={{ enableChangeListener: false }}
      useSuspense={false}>
      <RepoBridge>{children}</RepoBridge>
    </SQLiteProvider>
  );
}

export function useRepo() {
  const c = useContext(RepoCtx);
  if (!c) throw new Error("useRepo ต้องอยู่ใต้ HadithProvider");
  return c;
}
