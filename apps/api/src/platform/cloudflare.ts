// ของเฉพาะ Cloudflare ห่อไว้ที่นี่ที่เดียว (D-010: ต้องย้ายไป VPS ได้)
import { drizzle } from "drizzle-orm/d1";
import * as schema from "@hlog/db";

export interface Env {
  DB: D1Database;
  BUNDLES: R2Bucket;   // pack ข้อมูลหะดีษ (latest.json + *.sqlite.gz) — อัปโหลดด้วย scripts/upload-bundles.ts
  BETTER_AUTH_SECRET: string;
  BETTER_AUTH_URL: string;
  // ทุกตัวเป็น optional: ไม่มี secret = provider นั้นปิด
  GOOGLE_CLIENT_ID?: string; GOOGLE_CLIENT_SECRET?: string;
  APPLE_CLIENT_ID?: string; APPLE_CLIENT_SECRET?: string; APPLE_APP_BUNDLE_ID?: string;
  MICROSOFT_CLIENT_ID?: string; MICROSOFT_CLIENT_SECRET?: string;
  LINE_TH_CLIENT_ID?: string; LINE_TH_CLIENT_SECRET?: string;
  LINE_JP_CLIENT_ID?: string; LINE_JP_CLIENT_SECRET?: string;
  MS_TRANSLATOR_KEY?: string; MS_TRANSLATOR_REGION?: string;   // Microsoft Translator (ไม่มี key = ใช้ตัวสำรองทดสอบ)
  ENV?: "dev" | "prod";
}

export const makeDb = (env: Env) => drizzle(env.DB, { schema });
