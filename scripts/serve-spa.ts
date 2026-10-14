// เสิร์ฟเว็บ build ของแอปแบบ SPA (path ที่ไม่มีไฟล์ → index.html) สำหรับพรีวิว/ถ่ายภาพ · bun scripts/serve-spa.ts [dir] [port]
const dir = process.argv[2] ?? "/tmp/hlog-web", port = Number(process.argv[3] ?? 8123);
Bun.serve({ port, async fetch(req) {
  const p = decodeURIComponent(new URL(req.url).pathname);
  const f = Bun.file(dir + p);
  return (p !== "/" && (await f.exists())) ? new Response(f) : new Response(Bun.file(dir + "/index.html"), { headers: { "content-type": "text/html" } });
} });
console.log(`http://localhost:${port}`);
