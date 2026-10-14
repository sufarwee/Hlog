import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { genericOAuth, line } from "better-auth/plugins/generic-oauth";
import { expo } from "@better-auth/expo";
import { user, session, account, verification, profiles } from "@hlog/db";
import { makeDb, type Env } from "./platform/cloudflare";

/** providers ที่เปิดอยู่จริง (มี secret ครบ) — ใช้ทั้งตั้งค่า auth และบอกแอปว่าจะโชว์ปุ่มไหน */
export function enabledProviders(env: Env) {
  const has = (a?: string, b?: string) => Boolean(a && b);
  return {
    line: has(env.LINE_TH_CLIENT_ID, env.LINE_TH_CLIENT_SECRET) || has(env.LINE_JP_CLIENT_ID, env.LINE_JP_CLIENT_SECRET),
    google: has(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET),
    apple: has(env.APPLE_CLIENT_ID, env.APPLE_CLIENT_SECRET),
    microsoft: has(env.MICROSOFT_CLIENT_ID, env.MICROSOFT_CLIENT_SECRET),
  };
}

export function createAuth(env: Env) {
  const on = enabledProviders(env);
  const isDev = env.ENV === "dev";

  const lineChannels = [
    env.LINE_TH_CLIENT_ID && env.LINE_TH_CLIENT_SECRET &&
      line({ providerId: "line-th", clientId: env.LINE_TH_CLIENT_ID, clientSecret: env.LINE_TH_CLIENT_SECRET }),
    env.LINE_JP_CLIENT_ID && env.LINE_JP_CLIENT_SECRET &&
      line({ providerId: "line-jp", clientId: env.LINE_JP_CLIENT_ID, clientSecret: env.LINE_JP_CLIENT_SECRET }),
  ].filter(Boolean) as ReturnType<typeof line>[];

  return betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    basePath: "/auth",
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(makeDb(env), { provider: "sqlite", schema: { user, session, account, verification } }),

    socialProviders: {
      ...(on.google && { google: { clientId: env.GOOGLE_CLIENT_ID!, clientSecret: env.GOOGLE_CLIENT_SECRET! } }),
      ...(on.apple && { apple: {
        clientId: env.APPLE_CLIENT_ID!, clientSecret: env.APPLE_CLIENT_SECRET!,
        ...(env.APPLE_APP_BUNDLE_ID && { appBundleIdentifier: env.APPLE_APP_BUNDLE_ID }),
      } }),
      ...(on.microsoft && { microsoft: { clientId: env.MICROSOFT_CLIENT_ID!, clientSecret: env.MICROSOFT_CLIENT_SECRET!, tenantId: "common" } }),
    },

    // ผู้ใช้คนเดียวกันล็อกอินด้วยหลายวิธี → รวมเป็นบัญชีเดียว (เฉพาะ provider ที่ยืนยันอีเมลแล้ว)
    // ทดสอบ e2e ในเครื่องเท่านั้น — prod ปิด (ไม่มีรหัสผ่านในระบบจริง ตาม D-016/D-018)
    emailAndPassword: { enabled: isDev },

    // สร้าง profile ว่างให้อัตโนมัติตอน login ครั้งแรก → แอปค่อย PUT /me/profile ด้วยค่าจาก onboarding
    databaseHooks: {
      user: { create: { after: async (u) => {
        await makeDb(env).insert(profiles).values({ userId: u.id, displayName: u.name ?? null, updatedAt: 0 }).onConflictDoNothing();
      } } },
    },

    account: { accountLinking: { enabled: true, trustedProviders: ["google", "apple", "microsoft", "line-th", "line-jp"] } },

    plugins: [
      expo(),
      ...(lineChannels.length ? [genericOAuth({ config: lineChannels })] : []),
    ],

    trustedOrigins: [
      "hlog://",                         // deep link ของแอป
      "https://appleid.apple.com",
      ...(isDev ? ["exp://", "exp://172.20.*.*:*/*", "exp://192.168.*.*:*/*", "exp://10.*.*.*:*/*", "http://localhost:8081", "http://localhost:4321"] : []),
    ],
  });
}
