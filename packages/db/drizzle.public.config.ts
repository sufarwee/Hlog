import { defineConfig } from "drizzle-kit";
// schema ข้อมูลสาธารณะ (master.sqlite / bundle) แยกจาก D1 ของผู้ใช้
export default defineConfig({ dialect: "sqlite", schema: "./src/schema/public.ts", out: "./migrations-public" });
