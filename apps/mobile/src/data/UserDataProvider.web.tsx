// เวอร์ชันเว็บ (พรีวิว dev): sql.js ในหน่วยความจำ — ข้อมูลหายเมื่อรีเฟรช (เว็บจริงใช้ Astro ไม่ใช่ตัวนี้)
import React, { createContext, useContext, useEffect, useState } from "react";
import { createUserData, type UserData } from "@hlog/core";
import { loadSqlJs } from "@/lib/sqljs.web";

const Ctx = createContext<UserData | null>(null);
export function UserDataProvider({ children }: { children: React.ReactNode }) {
  const [ud, setUd] = useState<UserData | null>(null);
  useEffect(() => {
    let on = true;
    (async () => {
      const SQL = await loadSqlJs(); const db = new SQL.Database();
      const data = await createUserData({
        all: async (sql, params = []) => { const st = db.prepare(sql); st.bind(params as any[]); const rows: any[] = []; while (st.step()) rows.push(st.getAsObject()); st.free(); return rows; },
        run: async (sql, params = []) => { db.run(sql, params as any[]); },
      });
      if (on) setUd(data);
    })();
    return () => { on = false; };
  }, []);
  if (!ud) return null;
  return <Ctx.Provider value={ud}>{children}</Ctx.Provider>;
}
export function useUserData(): UserData {
  const c = useContext(Ctx);
  if (!c) throw new Error("useUserData ต้องอยู่ใต้ UserDataProvider");
  return c;
}
