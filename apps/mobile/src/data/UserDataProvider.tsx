// ข้อมูลผู้ใช้ในเครื่อง (hlog-user.db) — แยกไฟล์จากข้อมูลหะดีษ เพื่อ "อัปเดตหะดีษ" ไม่ทำให้ข้อมูลผู้ใช้หาย
import React, { createContext, useContext, useEffect, useState } from "react";
import { openDatabaseAsync } from "expo-sqlite";
import { createUserData, type UserData } from "@hlog/core";

const Ctx = createContext<UserData | null>(null);
export function UserDataProvider({ children }: { children: React.ReactNode }) {
  const [ud, setUd] = useState<UserData | null>(null);
  useEffect(() => {
    let on = true;
    (async () => {
      const db = await openDatabaseAsync("hlog-user.db");
      const data = await createUserData({
        all: (sql, params = []) => db.getAllAsync(sql, params as any[]),
        run: async (sql, params = []) => { await db.runAsync(sql, params as any[]); },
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
