import { authClient } from "./auth-client";
import { API_URL } from "./config";
import type { LoginMethod } from "@hlog/core";

/** เรียก API ที่ต้อง login (แนบ cookie จาก better-auth expo client) — ล้มเหลว/ไม่มีเน็ต = คืน null เงียบๆ (แอปทำงานในเครื่องได้อยู่แล้ว) */
export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response | null> {
  try {
    const cookie = await authClient.getCookie();
    return await fetch(API_URL + path, {
      ...init,
      headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}), ...(init.headers ?? {}) },
      credentials: "omit",
    });
  } catch { return null; }
}

export async function fetchEnabledProviders(): Promise<Partial<Record<LoginMethod, boolean>>> {
  try {
    const r = await fetch(API_URL + "/auth-providers");
    return r.ok ? await r.json() : {};
  } catch { return {}; }
}
