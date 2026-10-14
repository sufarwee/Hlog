import { Hono } from "hono";
import { cors } from "hono/cors";
import { createAuth, enabledProviders } from "./auth";
import type { Env } from "./platform/cloudflare";
import { me } from "./me";
import { tr } from "./translate";

const app = new Hono<{ Bindings: Env }>();

app.use("/auth/*", cors({
  origin: (o) => o, allowHeaders: ["content-type", "authorization"],
  allowMethods: ["GET", "POST", "OPTIONS"], credentials: true,
}));

app.use("/me/*", cors({ origin: (o) => o, allowHeaders: ["content-type", "authorization"], allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"], credentials: true }));
app.route("/me", me);

// Better Auth จัดการทุกอย่างใต้ /auth/* (sign-in/social, sign-in/oauth2, session ฯลฯ)
app.on(["GET", "POST"], "/auth/*", (c) => createAuth(c.env).handler(c.req.raw));

// แอปเรียกเพื่อรู้ว่าจะแสดงปุ่ม login ไหนบ้าง (เฉพาะที่ตั้งค่าแล้ว)
app.use("/auth-providers", cors({ origin: "*" }));
app.get("/auth-providers", (c) => c.json(enabledProviders(c.env)));

// ข้อมูลหะดีษเสริม (D-022): แอปโหลด latest.json แล้วโหลด pack ที่เลือก · ไฟล์ไม่เปลี่ยนเมื่อชื่อเดิม → cache ยาวได้ (ชื่อมีเวอร์ชัน)
app.use("/bundle/*", cors({ origin: "*", allowMethods: ["GET", "HEAD", "OPTIONS"] }));
app.get("/bundle/:file", async (c) => {
  const file = c.req.param("file");
  if (!/^(latest\.json|[a-z0-9-]+-v\d+\.sqlite\.gz)$/.test(file)) return c.json({ error: "not_found" }, 404);   // อนุญาตเฉพาะชื่อที่ build-bundle สร้าง
  const obj = await c.env.BUNDLES.get(file);
  if (!obj) return c.json({ error: "not_found" }, 404);
  const h = new Headers();
  h.set("content-type", file.endsWith(".json") ? "application/json" : "application/gzip");
  h.set("content-length", String(obj.size));
  h.set("cache-control", file === "latest.json" ? "public, max-age=300" : "public, max-age=31536000, immutable");
  h.set("etag", obj.httpEtag);
  return new Response(obj.body, { headers: h });
});

app.route("/tr", tr);   // แปลคำ/วลีเพื่อการเรียนรู้ (D-034)

app.get("/health", (c) => c.json({ ok: true }));

export default app;
export type AppType = typeof app;
