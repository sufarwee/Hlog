// เครื่องมือ dev: คุม Chrome headless ผ่าน CDP คลิกตาม flow แล้วถ่ายภาพ — ใช้ตรวจหน้าตาจริงของเว็บ build (bun scripts/shot.ts <outdir>)
// ต้องมี: เว็บ build เสิร์ฟที่ http://localhost:8123 (expo export --platform web) และ API ที่ :8787
const OUT = process.argv[2] ?? "/tmp/hlog-shots";
const THEME = process.argv[3] ?? "อบอุ่น";   // ชื่อธีมบนหน้าตั้งค่า (อบอุ่น/มืด/กระจก/กระจกมืด)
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

await view(390, 844);
await goto(BASE); await ev("localStorage.clear()"); await goto(BASE); await Bun.sleep(1500);
await shot("01-login");
await clickText("ข้ามไปก่อน  ›"); await Bun.sleep(800);
await clickText("ไทย"); await clickText("ถามอารมณ์ก่อน"); await clickText(THEME);
await shot("02-setup");
await clickText("เริ่มเลย"); await Bun.sleep(4000);           // โหลด sql.js + DB 24MB
await shot("03-read-home");
const scrollTop = () => send("Runtime.evaluate",{expression:"document.querySelectorAll('*').forEach(e=>{e.scrollTop=0})"});
const clickLabel = async (label: string) => {
  const rect = await ev(`(()=>{const e=[...document.querySelectorAll('[aria-label]')].filter(x=>x.getAttribute('aria-label')==${JSON.stringify(label)}&&x.getBoundingClientRect().width>0).pop(); if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
  if (!rect) { console.log("  ✗ ไม่พบ:", label); return; }
  for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: rect.x, y: rect.y, button: "left", clickCount: 1 });
  await Bun.sleep(900);
};
const nav = async (label: string) => { await clickText(label); await Bun.sleep(1200); await scrollTop(); await Bun.sleep(300); };
// ---- เก็บหะดีษ + บัตรทบทวน (ใช้การนำทางในแอป เพราะข้อมูลผู้ใช้บนเว็บอยู่ในหน่วยความจำ) ----
await goto(BASE + "hadith/10611400"); await Bun.sleep(3500);
await clickText("เก็บไว้"); await clickText("ทำเป็นบัตร"); await Bun.sleep(500);
await shot("04-reader-saved");
await clickLabel("กลับ"); await Bun.sleep(1200);
await nav("คลัง"); await shot("05-library");
await clickText("เพิ่มโน้ต / ย้ายโฟลเดอร์"); await Bun.sleep(500); await shot("06-library-note");
await clickText("บัตรทบทวน"); await Bun.sleep(1500); await shot("07-cards-front");
await clickText("ขอคำใบ้"); await Bun.sleep(500); await shot("07b-cards-hint"); await clickText("ดูเฉลย"); await Bun.sleep(800); await shot("08-cards-back");
await clickText("ง่าย"); await Bun.sleep(1000); await shot("09-cards-done");
// ---- ทดสอบ ----
await clickLabel("กลับ"); await Bun.sleep(800); await nav("ทดสอบ"); await shot("10-test-tab");
await clickText("แบบทดสอบหะดีษ"); await Bun.sleep(1200); await shot("11-quiz-levels");
await clickText("เริ่มทดสอบ"); await Bun.sleep(1800); await shot("12-quiz-q1");
const opt = await ev(`(()=>{const e=[...document.querySelectorAll('[role=button]')].filter(x=>(x.textContent||'').startsWith('ข')&&x.getBoundingClientRect().height>40).pop();const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
for (const type of ["mousePressed","mouseReleased"]) await send("Input.dispatchMouseEvent",{type,x:opt.x,y:opt.y,button:"left",clickCount:1}); await Bun.sleep(800); await shot("13-quiz-answered");
await goto(BASE + "puzzle"); await Bun.sleep(3500); await shot("14-puzzle-list");
await clickText("อ่านอัลกุรอาน"); await Bun.sleep(1200); await shot("15-puzzle-board");
await ev("window.__hlogSolve && window.__hlogSolve()"); await Bun.sleep(2000); await shot("16-puzzle-won");
await goto(BASE + "me"); await Bun.sleep(3500); await shot("18-me");
await goto(BASE + "notifications"); await Bun.sleep(3500);
await clickText("แนะนำตามเวลาละหมาด 5 เวลา"); await Bun.sleep(1500); await shot("17-notifications");
console.log(errors.length ? "JS errors:\n" + [...new Set(errors)].join("\n") : "ไม่มี JS exception");
ws.close(); chrome.kill();
