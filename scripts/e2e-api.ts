// e2e: เปิด wrangler dev จริง + D1 local ใหม่ แล้วทดสอบ /me/* ทั้งหมด · รัน: bun scripts/e2e-api.ts
import { $ } from "bun";
const API = "http://localhost:8799";
const ORIGIN = { origin: API };
let pass = 0, fail = 0;
const ok = (name: string, cond: boolean, extra?: unknown) => {
  if (cond) { pass++; console.log("  ✓", name); } else { fail++; console.log("  ✗", name, extra ?? ""); }
};

await $`rm -rf apps/api/.wrangler/state`.quiet();
await $`cd apps/api && bunx wrangler d1 migrations apply hlog --local`.quiet();
const srv = Bun.spawn(["bunx", "wrangler", "dev", "--port", "8799", "--var", "BETTER_AUTH_URL:http://localhost:8799"], { cwd: "apps/api", stdout: "ignore", stderr: "ignore" });
try {
  for (let i = 0; i < 40; i++) { try { if ((await fetch(API + "/health")).ok) break; } catch {} await Bun.sleep(500); }

  const signup = async (email: string) => {
    const r = await fetch(API + "/auth/sign-up/email", { method: "POST", headers: { "content-type": "application/json", ...ORIGIN },
      body: JSON.stringify({ email, password: "dev-password-123", name: email.split("@")[0] }) });
    const cookie = (r.headers.getSetCookie() ?? []).map((c) => c.split(";")[0]).join("; ");
    return { status: r.status, cookie };
  };
  const call = (cookie: string, method: string, path: string, body?: unknown) =>
    fetch(API + path, { method, headers: { "content-type": "application/json", cookie, ...ORIGIN }, body: body === undefined ? undefined : JSON.stringify(body) });
  const sync = async (cookie: string, since: number, changes: any = {}) => (await call(cookie, "POST", "/me/sync", { since, changes })).json() as Promise<any>;

  console.log("== auth");
  ok("ไม่ login → 401", (await call("", "GET", "/me/profile")).status === 401);
  const A = await signup("a@test.dev"); const B = await signup("b@test.dev");
  ok("สมัคร dev user A/B ได้ session", A.status === 200 && !!A.cookie && !!B.cookie, A);

  console.log("== profile");
  let p: any = await (await call(A.cookie, "GET", "/me/profile")).json();
  ok("profile ถูกสร้างอัตโนมัติ (ค่าเริ่มต้น th/random)", p.localLang === "th" && p.openMode === "random" && p.updatedAt === 0, p);
  p = await (await call(A.cookie, "PUT", "/me/profile", { localLang: "ja", openMode: "mood", theme: "forest", updatedAt: 2000 })).json();
  ok("PUT profile แล้วค่าเปลี่ยน", p.localLang === "ja" && p.openMode === "mood" && p.theme === "forest", p);
  p = await (await call(A.cookie, "PUT", "/me/profile", { localLang: "vi", updatedAt: 1000 })).json();
  ok("LWW: ค่าเก่ากว่าไม่ทับ", p.localLang === "ja", p);
  ok("ค่าไม่ถูกต้อง → 400", (await call(A.cookie, "PUT", "/me/profile", { openMode: "x", updatedAt: 1 })).status === 400);

  console.log("== sync: เครื่อง 1 ส่ง, เครื่อง 2 รับ");
  const T = Date.now() - 10_000;
  const r1 = await sync(A.cookie, 0, {
    folders: [{ id: "f1", name: "อ่านตอนเศร้า", kind: "hadith", sort: 0, updatedAt: T }],
    bookmarks: [{ id: "h1", hadithId: 1, folderId: "f1", note: "ชอบมาก", createdAt: T, updatedAt: T }],
    vault: [{ id: "v5", vocabId: 5, srsDue: 20000, srsInterval: 1, srsEase: 2.5, srsReps: 1, createdAt: T, updatedAt: T }],
    slots: [{ id: "s1", slotNo: 1, timeLocal: "06:10", label: "fajr", enabled: true, updatedAt: T }],
    progress: [{ id: "puzzle:kaaba", game: "puzzle", levelId: "kaaba", score: 80, best: 80, updatedAt: T }],
    events: [{ id: "e1", type: "open", meta: { mode: "mood" }, at: T }, { id: "e1", type: "open", at: T }],
  });
  ok("push สำเร็จ ไม่มี rejected", r1.rejected.length === 0, r1.rejected);
  ok("ไม่ echo แถวที่เพิ่งส่งกลับมา", Object.keys(r1.changes).length === 0, r1.changes);
  const r2 = await sync(A.cookie, 0);
  ok("เครื่อง 2 pull ได้ครบ 5 ตาราง", ["folders","bookmarks","vault","slots","progress"].every((k) => r2.changes[k]?.length === 1), Object.keys(r2.changes));
  ok("ข้อมูลตรง (note/folder/srs)", r2.changes.bookmarks[0].note === "ชอบมาก" && r2.changes.bookmarks[0].folderId === "f1" && r2.changes.vault[0].srsDue === 20000);
  ok("response ไม่หลุด userId ของตัวเองออกมา", r2.changes.bookmarks[0].userId === undefined);
  const r2b = await sync(A.cookie, r2.cursor);
  ok("pull ซ้ำด้วย cursor ใหม่ → ว่าง", Object.keys(r2b.changes).length === 0 && r2b.more === false, r2b);

  console.log("== LWW / ลบ / id ผิด");
  await sync(A.cookie, r2.cursor, { bookmarks: [{ id: "h1", hadithId: 1, folderId: null, note: "เก่ากว่า", createdAt: T, updatedAt: T - 5000 }] });
  const r3 = await sync(A.cookie, 0);
  ok("ส่งของเก่ากว่า → server ไม่ทับ", r3.changes.bookmarks[0].note === "ชอบมาก", r3.changes.bookmarks[0]);
  await sync(A.cookie, 0, { bookmarks: [{ id: "h1", hadithId: 1, folderId: null, note: "ใหม่กว่า", createdAt: T, updatedAt: T + 5000, deletedAt: T + 5000 }] });
  const r4 = await sync(A.cookie, r3.cursor);
  ok("ลบ (tombstone) ถูกส่งไปเครื่องอื่น", r4.changes.bookmarks?.[0]?.deletedAt === T + 5000 && r4.changes.bookmarks[0].note === "ใหม่กว่า", r4.changes);
  const bad = await sync(A.cookie, 0, { bookmarks: [{ id: "x999", hadithId: 7, createdAt: T, updatedAt: T }], slots: [{ id: "s1", slotNo: 9, timeLocal: "25:00", updatedAt: T }] });
  ok("id ไม่ตรงกฎ/ค่าผิด → rejected ไม่พังทั้งคำขอ", bad.rejected.length === 2, bad.rejected);
  const future = await sync(A.cookie, 0, { vault: [{ id: "v6", vocabId: 6, srsDue: 1, createdAt: T, updatedAt: 9_999_999_999_999 }] });
  const r5 = await sync(A.cookie, 0);
  const v6 = r5.changes.vault.find((r: any) => r.id === "v6");
  ok("นาฬิกาเดินเร็ว → ถูก clamp (ไม่ชนะตลอดไป)", v6.updatedAt < Date.now() + 120_000, v6.updatedAt);

  console.log("== แยกผู้ใช้");
  const rb = await sync(B.cookie, 0);
  ok("B ไม่เห็นข้อมูลของ A", Object.keys(rb.changes).length === 0, rb.changes);
  await sync(B.cookie, 0, { bookmarks: [{ id: "h1", hadithId: 1, note: "ของ B", createdAt: T, updatedAt: T + 99999 }] });
  const ra = await sync(A.cookie, 0);
  ok("B เขียน id ซ้ำ (h1) ไม่ทับของ A", ra.changes.bookmarks[0].note === "ใหม่กว่า", ra.changes.bookmarks[0]);

  console.log("== ขีดจำกัด");
  const many = Array.from({ length: 101 }, (_, i) => ({ id: `h${i + 1}`, hadithId: i + 1, createdAt: T, updatedAt: T }));
  ok("เกิน 100 changes → 413", (await call(A.cookie, "POST", "/me/sync", { since: 0, changes: { bookmarks: many } })).status === 413);
  const hundred = many.slice(0, 100).map((r) => ({ ...r, hadithId: r.hadithId + 1000, id: `h${r.hadithId + 1000}` }));
  const big = await sync(A.cookie, 0, { bookmarks: hundred });
  ok("ส่งพร้อมกัน 100 แถวได้ (chunk ตามพารามิเตอร์ D1)", big.rejected.length === 0, big.rejected);
  let cur = 0, seen = 0, loops = 0, more = true;
  while (more && loops++ < 10) { const r = await sync(A.cookie, cur); seen += r.changes.bookmarks?.length ?? 0; cur = r.cursor; more = r.more; }
  ok("pull มากกว่า 200 แถว → แบ่งหน้าด้วย more/cursor ครบไม่ขาด", seen === 101 && !more, { seen, loops });

  console.log("== ลบบัญชี");
  ok("ไม่ยืนยัน → 400", (await call(A.cookie, "DELETE", "/me", {})).status === 400);
  ok("ลบบัญชีสำเร็จ", (await (await call(A.cookie, "DELETE", "/me", { confirm: "DELETE" })).json() as any).deleted === true);
  ok("หลังลบ session ใช้ไม่ได้ (401)", (await call(A.cookie, "GET", "/me/profile")).status === 401);
  const rows = JSON.parse(await $`cd apps/api && bunx wrangler d1 execute hlog --local --json --command "select (select count(*) from bookmarks) b, (select count(*) from vault) v, (select count(*) from user_events) e, (select count(*) from user) u"`.text())[0].results[0];
  ok("ข้อมูลของ A หายหมดจาก D1 (เหลือของ B)", rows.v === 0 && rows.e === 0 && rows.u === 1 && rows.b === 1, rows);
  ok("B ยังอยู่ปกติ", (await sync(B.cookie, 0)).changes.bookmarks?.[0]?.note === "ของ B");
} finally {
  srv.kill();
  await $`pkill -f "wrangler dev --port 8799"`.quiet().nothrow();
}
console.log(`\n${pass} ผ่าน · ${fail} ไม่ผ่าน`);
process.exit(fail ? 1 : 0);
