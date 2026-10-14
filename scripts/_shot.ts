// เครื่องมือ dev: คุม Chrome headless ผ่าน CDP คลิกตาม flow แล้วถ่ายภาพ — ใช้ตรวจหน้าตาจริงของเว็บ build (bun scripts/shot.ts <outdir>)
// ต้องมี: เว็บ build เสิร์ฟที่ http://localhost:8123 (expo export --platform web) และ API ที่ :8787
const OUT = process.argv[2] ?? "/tmp/hlog-shots";
const BASE = "http://localhost:8123/";
await Bun.$`mkdir -p ${OUT}`;
const chrome = Bun.spawn(["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "--headless=new", "--remote-debugging-port=9333",
  "--user-data-dir=/tmp/chrome-hlog-shots", "--no-first-run", "--hide-scrollbars", "about:blank"], { stdout: "ignore", stderr: "ignore" });
let tgt: any;
for (let i = 0; i < 40 && !tgt; i++) { await Bun.sleep(300); try { tgt = await (await fetch("http://localhost:9333/json/new?about:blank", { method: "PUT" })).json(); } catch {} }
const ws = new WebSocket(tgt.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map<number, (v: any) => void>();
ws.onmessage = (m) => { const d = JSON.parse(String(m.data)); if (d.id && pending.has(d.id)) { pending.get(d.id)!(d); pending.delete(d.id); } };
const send = (method: string, params: any = {}) => new Promise<any>((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr: string) => (await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;
const view = (w: number, h: number) => send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: w < 600 });
const goto = async (u: string) => { await send("Page.navigate", { url: u }); await Bun.sleep(2500); };
const shot = async (name: string) => {
  const r = await send("Page.captureScreenshot", { format: "png" });
  await Bun.write(`${OUT}/${name}.png`, Buffer.from(r.result.data, "base64")); console.log("  📷", name);
};
const clickText = async (text: string) => {
  const rect = await ev(`(()=>{const els=[...document.querySelectorAll('[role=button],[role=radio],a,div,span')].filter(e=>e.textContent&&e.textContent.trim()==${JSON.stringify(text)}&&e.getBoundingClientRect().width>0);
    const e=els[els.length-1]; if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
  if (!rect) { console.log("  ✗ ไม่พบปุ่ม:", text); return false; }
  for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: rect.x, y: rect.y, button: "left", clickCount: 1 });
  await Bun.sleep(900); return true;
};
const errors: string[] = [];
await send("Runtime.enable"); await send("Page.enable");
ws.addEventListener("message", (m) => { const d = JSON.parse(String(m.data)); if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails?.exception?.description?.split("\n")[0] ?? "exception"); });

await view(390, 2300);
await goto(BASE); await ev("localStorage.clear()"); await goto(BASE); await Bun.sleep(1500);
await clickText("ข้ามไปก่อน  ›"); await Bun.sleep(800);
await clickText("ไทย"); await clickText("ถามอารมณ์ก่อน"); await clickText(process.argv[4] ?? "อบอุ่น");
await clickText("เริ่มเลย"); await Bun.sleep(4000);
await goto(BASE + "hadith/" + (process.argv[3] ?? "1")); await Bun.sleep(3500);
await shot("hadith-tall");
ws.close(); chrome.kill(); process.exit(0);
