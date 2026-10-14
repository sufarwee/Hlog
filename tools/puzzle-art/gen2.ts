// ภาพต่อภาพชุด v2 (2026-10-15, ui-v2-brief.md): "กิจกรรมทางศาสนา" ผ่านสิ่งของ — ไม่มีคน/ใบหน้า/ตัวหนังสือ
// สไตล์เรียบหรูชุดเดียวกัน: พื้นงาช้างหรือเขียวมรกต + ลายดาว 8 แฉกจางๆ + กรอบทองบาง + วัตถุกลางภาพมีเงานุ่ม
// รัน: bun gen2.ts → apps/mobile/assets/puzzles/v2-*.png (1024²) + data/puzzle-sheet.png
import { Resvg } from "@resvg/resvg-js";
import { mkdirSync, writeFileSync } from "node:fs";

const OUT = new URL("../../apps/mobile/assets/puzzles/", import.meta.url).pathname; mkdirSync(OUT, { recursive: true });
const C = { ivory1: "#FAF4E8", ivory2: "#EADBBF", em1: "#1E5245", em2: "#0D241E", gold: "#C9A24E", goldL: "#E6C98A", goldD: "#9C7A32",
  green: "#1E5B47", greenL: "#3E8068", cream: "#FFF9EE", wood: "#8B5E3C", woodD: "#5C3B22", brass: "#C79A45", brassL: "#E8C27A", water: "#7FC4D9", waterD: "#4B9DB8",
  date: "#6B2E1E", dateL: "#8E4430", stone: "#D8CBB3", ink: "#1B1814", maroon: "#7E2C2C", white: "#FFFFFF" };

const tile = (id: string, color: string, op: number) => {
  // ลายดาว 8 แฉก (สองสี่เหลี่ยมซ้อน) ปูทั้งภาพ
  const s = 64, r = 18, sq = (rot: number) => Array.from({ length: 4 }, (_, k) => { const a = (Math.PI / 2) * k + rot; return `${(32 + r * Math.cos(a)).toFixed(1)},${(32 + r * Math.sin(a)).toFixed(1)}`; }).join(" ");
  return `<pattern id="${id}" width="${s}" height="${s}" patternUnits="userSpaceOnUse"><g fill="none" stroke="${color}" stroke-width="1.2" opacity="${op}"><polygon points="${sq(0)}"/><polygon points="${sq(Math.PI / 4)}"/></g></pattern>`;
};
function frame(dark: boolean, body: string, extraDefs = "") {
  const bg = dark ? `<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.em1}"/><stop offset="1" stop-color="${C.em2}"/></linearGradient>`
    : `<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.ivory1}"/><stop offset="1" stop-color="${C.ivory2}"/></linearGradient>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="1024" height="1024"><defs>${bg}${tile("pt", dark ? C.goldL : C.goldD, dark ? 0.1 : 0.12)}
    <radialGradient id="glow" cx="0.5" cy="0.45" r="0.5"><stop offset="0" stop-color="${dark ? C.goldL : C.white}" stop-opacity="${dark ? 0.22 : 0.7}"/><stop offset="1" stop-color="${dark ? C.goldL : C.white}" stop-opacity="0"/></radialGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.goldL}"/><stop offset="0.5" stop-color="${C.gold}"/><stop offset="1" stop-color="${C.goldD}"/></linearGradient>
    <linearGradient id="brass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.goldD}"/><stop offset="0.45" stop-color="${C.brassL}"/><stop offset="1" stop-color="${C.goldD}"/></linearGradient>
    ${extraDefs}</defs>
    <rect width="512" height="512" fill="url(#bg)"/><rect width="512" height="512" fill="url(#pt)"/><circle cx="256" cy="240" r="230" fill="url(#glow)"/>
    ${body}
    <rect x="14" y="14" width="484" height="484" rx="22" fill="none" stroke="url(#gold)" stroke-width="2.5"/><rect x="22" y="22" width="468" height="468" rx="17" fill="none" stroke="${C.gold}" stroke-width="0.8" opacity="0.6"/></svg>`;
}
const shadow = (cx: number, cy: number, rx: number, dark: boolean) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.12}" fill="#000" opacity="${dark ? 0.35 : 0.14}"/>`;
const star = (cx: number, cy: number, r: number, fill: string, op = 1) => { const pts = Array.from({ length: 8 }, (_, i) => { const a = (Math.PI / 4) * i - Math.PI / 2, rr = i % 2 ? r * 0.42 : r; return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`; }).join(" "); return `<polygon points="${pts}" fill="${fill}" opacity="${op}"/>`; };

const art: Record<string, string> = {
  // 1) ละศีลอด: จันทร์เสี้ยว · ตะเกียงแขวน · ชามอินทผลัม · แก้วน้ำ
  iftar: frame(true, `
    <mask id="cm"><rect width="512" height="512" fill="#fff"/><circle cx="402" cy="96" r="44" fill="#000"/></mask><circle cx="378" cy="112" r="50" fill="url(#gold)" mask="url(#cm)"/>
    ${star(300, 80, 7, C.goldL, 0.8)}${star(452, 170, 6, C.goldL, 0.7)}
    <line x1="120" y1="22" x2="120" y2="78" stroke="${C.gold}" stroke-width="2"/><path d="M104 78 H136 L130 92 H110Z" fill="url(#brass)"/>
    <path d="M106 92 H134 L142 150 Q120 168 98 150Z" fill="${C.goldL}" opacity="0.35" stroke="url(#gold)" stroke-width="3"/><path d="M120 96 V160 M108 100 L102 150 M132 100 L138 150" stroke="${C.gold}" stroke-width="1.5"/>
    <circle cx="120" cy="128" r="9" fill="${C.goldL}"/><path d="M98 150 Q120 168 142 150 L136 164 H104Z" fill="url(#brass)"/>
    ${shadow(256, 424, 190, true)}
    <path d="M90 360 H422 Q418 386 400 392 H112 Q94 386 90 360Z" fill="${C.woodD}"/><rect x="90" y="352" width="332" height="12" rx="6" fill="${C.wood}"/>
    <path d="M150 300 Q156 356 236 356 Q316 356 322 300Z" fill="${C.cream}"/><path d="M150 300 H322" stroke="url(#gold)" stroke-width="4"/><path d="M160 318 Q236 332 312 318" stroke="${C.gold}" stroke-width="1.5" fill="none" opacity="0.7"/>
    ${[[188, 288, -20], [216, 282, 10], [246, 286, -5], [274, 290, 18], [204, 296, 30], [236, 296, -25], [262, 298, 5]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="17" ry="10" transform="rotate(${r} ${x} ${y})" fill="${C.date}"/><ellipse cx="${x! - 4}" cy="${y! - 3}" rx="6" ry="3" transform="rotate(${r} ${x} ${y})" fill="${C.dateL}"/>`).join("")}
    <path d="M346 250 H392 L386 352 H352Z" fill="${C.white}" opacity="0.25" stroke="${C.cream}" stroke-width="2.5"/><path d="M349 286 H389 L386 352 H352Z" fill="${C.water}" opacity="0.55"/><path d="M356 262 L360 340" stroke="${C.white}" stroke-width="3" opacity="0.5"/>`),

  // 2) อ่านอัลกุรอาน: แท่นวางไม้ (เราะฮัล) + เล่มเปิดขอบทอง + โคมเล็ก
  quran: frame(false, `
    ${shadow(256, 440, 170, false)}
    <path d="M128 440 L384 300 M384 440 L128 300" stroke="${C.woodD}" stroke-width="22" stroke-linecap="round"/><path d="M128 440 L384 300 M384 440 L128 300" stroke="${C.wood}" stroke-width="12" stroke-linecap="round"/>
    <path d="M256 188 Q186 160 104 182 V330 Q186 312 256 340Z" fill="${C.cream}" stroke="url(#gold)" stroke-width="4"/>
    <path d="M256 188 Q326 160 408 182 V330 Q326 312 256 340Z" fill="${C.white}" stroke="url(#gold)" stroke-width="4"/>
    <path d="M256 188 V340" stroke="${C.goldD}" stroke-width="3"/>
    <rect x="124" y="200" width="112" height="118" rx="6" fill="none" stroke="${C.gold}" stroke-width="1.5" opacity="0.8"/><rect x="276" y="200" width="112" height="118" rx="6" fill="none" stroke="${C.gold}" stroke-width="1.5" opacity="0.8"/>
    ${[216, 234, 252, 270, 288, 304].map((y) => `<path d="M134 ${y} Q180 ${y - 6} 226 ${y}" stroke="${C.stone}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M286 ${y} Q332 ${y - 6} 378 ${y}" stroke="${C.stone}" stroke-width="4" fill="none" stroke-linecap="round"/>`).join("")}
    <path d="M330 176 V236 L340 228 L350 236 V172Z" fill="${C.green}"/>
    ${star(256, 112, 22, "url(#gold)")}${star(256, 112, 9, C.cream)}`),

  // 3) อาบน้ำละหมาด: เหยือกทองเหลือง (อิบรีก) เทน้ำลงอ่างหิน
  wudu: frame(false, `
    ${shadow(250, 448, 150, false)}
    <path d="M120 372 H380 Q376 430 320 446 H180 Q124 430 120 372Z" fill="${C.stone}"/><ellipse cx="250" cy="372" rx="130" ry="24" fill="${C.cream}" stroke="url(#gold)" stroke-width="3"/><ellipse cx="250" cy="374" rx="112" ry="17" fill="${C.water}"/>
    <ellipse cx="236" cy="372" rx="30" ry="6" fill="${C.white}" opacity="0.5"/>
    <path d="M224 184 Q216 154 228 134 H252 Q264 154 256 184Z" fill="url(#brass)"/><rect x="220" y="128" width="40" height="10" rx="4" fill="${C.goldD}"/><path d="M222 130 Q240 96 258 130Z" fill="url(#brass)"/><circle cx="240" cy="100" r="7" fill="${C.gold}"/>
    <path d="M196 180 Q160 230 186 280 Q214 312 266 312 Q318 312 330 270 Q346 222 284 180Z" fill="url(#brass)"/><path d="M200 236 Q262 254 324 236" stroke="${C.goldD}" stroke-width="3" fill="none"/>
    <path d="M190 200 Q150 200 150 236 Q150 272 188 278" stroke="url(#brass)" stroke-width="12" fill="none" stroke-linecap="round"/>
    <path d="M322 232 Q360 214 376 184 L390 192 Q374 228 332 258Z" fill="url(#brass)"/>
    <path d="M384 192 Q392 280 300 362" stroke="${C.water}" stroke-width="8" fill="none" stroke-linecap="round" opacity="0.9"/>
    ${[[312, 352], [290, 346], [326, 340]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${C.waterD}"/>`).join("")}`),

  // 4) ละหมาด: พรมละหมาดลายซุ้มมิหร็อบ + ลูกประคำ ใต้ซุ้มโค้ง
  salah: frame(true, `
    <path d="M136 470 V200 Q136 96 256 70 Q376 96 376 200 V470" fill="none" stroke="url(#gold)" stroke-width="3" opacity="0.7"/>
    ${shadow(256, 452, 150, true)}
    <path d="M176 446 L206 214 H306 L336 446Z" fill="${C.maroon}"/><path d="M188 432 L214 230 H298 L324 432Z" fill="none" stroke="url(#gold)" stroke-width="3"/>
    <path d="M224 300 Q228 252 256 240 Q284 252 288 300 V372 H224Z" fill="${C.green}" stroke="${C.goldL}" stroke-width="2"/>
    ${star(256, 276, 10, C.goldL)}
    ${[0, 1, 2, 3, 4, 5, 6, 7].map((k) => `<line x1="${180 + k * 21}" y1="446" x2="${178 + k * 21}" y2="462" stroke="${C.goldL}" stroke-width="2.5"/>`).join("")}
    ${Array.from({ length: 21 }, (_, k) => { const a = (Math.PI * 2 * k) / 21; return `<circle cx="${(390 + 34 * Math.cos(a)).toFixed(1)}" cy="${(410 + 18 * Math.sin(a)).toFixed(1)}" r="5" fill="url(#gold)"/>`; }).join("")}<path d="M390 428 L392 452" stroke="${C.gold}" stroke-width="4"/>`),

  // 5) อะซาน: หออะซานยามรุ่งอรุณ (ไม่มีคน)
  adhan: frame(false, `
    <defs><linearGradient id="dawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7D9B0"/><stop offset="1" stop-color="${C.ivory1}" stop-opacity="0"/></linearGradient></defs>
    <rect x="24" y="24" width="464" height="300" rx="16" fill="url(#dawn)" opacity="0.8"/>
    ${Array.from({ length: 9 }, (_, k) => { const a = Math.PI + (Math.PI * (k + 1)) / 10; return `<line x1="256" y1="400" x2="${(256 + 260 * Math.cos(a)).toFixed(0)}" y2="${(400 + 260 * Math.sin(a)).toFixed(0)}" stroke="${C.gold}" stroke-width="2" opacity="0.25"/>`; }).join("")}
    <circle cx="256" cy="400" r="70" fill="url(#gold)" opacity="0.55"/>
    ${shadow(256, 452, 120, false)}
    <rect x="226" y="190" width="60" height="262" fill="${C.green}"/><rect x="214" y="250" width="84" height="14" rx="4" fill="url(#gold)"/><rect x="214" y="330" width="84" height="12" rx="4" fill="url(#gold)"/>
    <rect x="234" y="150" width="44" height="44" fill="${C.greenL}"/><rect x="226" y="186" width="60" height="8" fill="url(#gold)"/>
    <path d="M234 150 Q256 94 278 150Z" fill="url(#gold)"/><line x1="256" y1="100" x2="256" y2="78" stroke="${C.gold}" stroke-width="3"/>
    <mask id="am"><rect width="512" height="512" fill="#fff"/><circle cx="262" cy="64" r="11" fill="#000"/></mask><circle cx="256" cy="68" r="12" fill="${C.gold}" mask="url(#am)"/>
    <path d="M246 210 Q256 196 266 210 V234 H246Z M246 280 Q256 266 266 280 V310 H246Z" fill="${C.goldL}" opacity="0.7"/>
    <path d="M60 452 Q60 400 110 400 Q160 400 160 452Z M352 452 Q352 400 402 400 Q452 400 452 452Z" fill="${C.green}" opacity="0.5"/>`),

  // 6) ให้ทาน: ตะกร้าขนมปังกับอินทผลัม (แบ่งปันอาหาร)
  sadaqah: frame(false, `
    ${shadow(256, 448, 180, false)}
    <path d="M112 300 H400 L372 440 H140Z" fill="${C.wood}"/>${[318, 346, 374, 402, 428].map((y) => `<path d="M${116 + (y - 300) * 0.2} ${y} H${396 - (y - 300) * 0.2}" stroke="${C.woodD}" stroke-width="3"/>`).join("")}
    ${[150, 190, 230, 270, 310, 350].map((x) => `<path d="M${x} 300 L${x + (x < 256 ? 6 : -6)} 440" stroke="${C.woodD}" stroke-width="2" opacity="0.6"/>`).join("")}
    <path d="M96 296 Q256 270 416 296 L410 312 Q256 290 102 312Z" fill="${C.woodD}"/>
    <path d="M150 300 Q140 236 210 228 Q270 224 268 300Z" fill="#D9A45F"/><path d="M170 268 L190 248 M196 270 L216 250 M222 272 L240 254" stroke="#B57A3A" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="320" cy="280" rx="70" ry="34" fill="#E2B474"/><path d="M276 272 Q320 258 364 272" stroke="#B57A3A" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M232 300 Q250 250 330 262 Q300 300 300 300Z" fill="${C.cream}" opacity="0.9"/><path d="M240 296 Q262 270 318 268" stroke="${C.gold}" stroke-width="2" fill="none"/>
    ${[[300, 262, -15], [324, 256, 12], [346, 264, -8]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="15" ry="9" transform="rotate(${r} ${x} ${y})" fill="${C.date}"/>`).join("")}
    ${star(380, 150, 18, "url(#gold)")}${star(132, 130, 10, C.gold, 0.7)}`),

  // 7) หัจญ์: กะอ์บะฮ์ + วงเฏาะวาฟ
  hajj: frame(true, `
    ${[200, 160, 122].map((r, k) => `<ellipse cx="256" cy="360" rx="${r + 30}" ry="${(r + 30) * 0.32}" fill="none" stroke="${C.cream}" stroke-width="${3 - k * 0.6}" opacity="${0.35 + k * 0.15}" stroke-dasharray="${k === 1 ? "2 10" : "none"}"/>`).join("")}
    ${shadow(256, 372, 110, true)}
    <path d="M176 196 L300 176 L344 196 L344 360 L300 380 L176 360Z" fill="${C.ink}"/><path d="M300 176 L344 196 L344 360 L300 380Z" fill="#2B2620"/>
    <path d="M176 196 L300 176 L344 196 L220 214Z" fill="#3A332B"/>
    <path d="M176 236 L300 222 L344 238 L344 254 L300 240 L176 254Z" fill="url(#gold)"/><path d="M300 222 L344 238 L344 254 L300 240Z" fill="${C.goldD}"/>
    <rect x="200" y="290" width="34" height="56" rx="3" fill="url(#gold)"/><rect x="207" y="298" width="20" height="40" fill="${C.goldD}"/>
    ${[80, 432].map((x) => `<rect x="${x - 8}" y="300" width="16" height="90" fill="${C.cream}" opacity="0.35"/><path d="M${x - 8} 300 L${x} 280 L${x + 8} 300Z" fill="${C.cream}" opacity="0.35"/>`).join("")}
    ${star(256, 96, 14, C.goldL, 0.8)}`),

  // 8) ซิกิร (รำลึกถึงอัลลอฮ์): ลูกประคำ 33 เม็ด + พู่ทอง
  dhikr: frame(true, `
    <circle cx="256" cy="236" r="120" fill="${C.goldL}" opacity="0.06"/>
    ${Array.from({ length: 33 }, (_, k) => { const a = -Math.PI / 2 + (Math.PI * 2 * k) / 34 + 0.09; const x = 256 + 128 * Math.cos(a), y = 230 + 128 * Math.sin(a); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11" fill="url(#gold)"/><circle cx="${(x - 3).toFixed(1)}" cy="${(y - 3).toFixed(1)}" r="3.5" fill="${C.cream}" opacity="0.6"/>`; }).join("")}
    <path d="M246 360 Q256 352 266 360 L262 384 H250Z" fill="${C.goldD}"/><rect x="246" y="384" width="20" height="10" rx="3" fill="url(#gold)"/>
    ${Array.from({ length: 9 }, (_, k) => `<line x1="${248 + k * 2}" y1="394" x2="${236 + k * 5}" y2="${452 + (k % 2) * 6}" stroke="${C.goldL}" stroke-width="2.2" stroke-linecap="round"/>`).join("")}
    ${star(256, 230, 26, C.goldL, 0.9)}${star(256, 230, 11, C.em1)}`),
};

const keys = Object.keys(art);
const sheetCells: string[] = [];
for (const [i, k] of keys.entries()) {
  const png = new Resvg(art[k]!, { fitTo: { mode: "width", value: 1024 } }).render().asPng();
  writeFileSync(`${OUT}v2-${k}.png`, png);
  sheetCells.push(`<image href="data:image/png;base64,${Buffer.from(png).toString("base64")}" x="${(i % 4) * 400}" y="${Math.floor(i / 4) * 400}" width="400" height="400"/>`);
}
const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="800">${sheetCells.join("")}</svg>`;
writeFileSync(new URL("../../data/puzzle-sheet.png", import.meta.url).pathname, new Resvg(sheet).render().asPng());
console.log("วาดแล้ว:", keys.join(", "));
