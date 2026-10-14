// เซิร์ฟเวอร์ทดสอบ pack ในเครื่อง (แทน R2): bun scripts/serve-bundles.ts [port=8790] · แอปตั้ง EXPO_PUBLIC_BUNDLE_URL=http://<IP เครื่อง>:8790
const PORT = Number(process.argv[2] ?? 8790);
const DIR = new URL("../data/bundles/", import.meta.url).pathname;
Bun.serve({ port: PORT, hostname: "0.0.0.0", async fetch(req) {
  const name = new URL(req.url).pathname.split("/").pop() ?? "";
  if (!/^(latest\.json|[a-z0-9-]+-v\d+\.sqlite\.gz)$/.test(name)) return new Response("not found", { status: 404 });
  const f = Bun.file(DIR + name); if (!(await f.exists())) return new Response("not found", { status: 404 });
  return new Response(f, { headers: { "access-control-allow-origin": "*", "content-type": name.endsWith(".json") ? "application/json" : "application/gzip" } });
} });
console.log(`เสิร์ฟ ${DIR} ที่ http://0.0.0.0:${PORT}/latest.json`);
