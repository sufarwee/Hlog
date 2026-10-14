// วาดภาพ puzzle ชั่วคราวด้วย SVG (D-012: ระบบสร้างเอง) — ภาพเรขาคณิตแบบ flat · ไม่มีใบหน้า/คน/ตัวหนังสือ
// รัน: bun gen.ts → apps/mobile/assets/puzzles/*.png (512×512) + data/puzzle-sheet.png (แผงตรวจตาทั้งชุด)
import { Resvg } from "@resvg/resvg-js";
import { mkdirSync, writeFileSync } from "node:fs";

const OUT = new URL("../../apps/mobile/assets/puzzles/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const P = { cream: "#F6EFDC", sand: "#E6C98B", sandD: "#D2A964", green: "#1F6B4A", greenL: "#5FA37C", teal: "#1E7F86", navy: "#12263F", navyL: "#25466E", gold: "#E3B341", maroon: "#8C2F39", stone: "#B9B2A3", stoneD: "#8E887B", wood: "#8A5A33", woodD: "#5E3B20", black: "#1B1B1F", white: "#FFFFFF", sky1: "#F9D9A8", sky2: "#8FD0D6", water: "#5BB6E0" };
const wrap = (inner: string, defs = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><defs>${defs}</defs>${inner}</svg>`;
const grad = (id: string, a: string, b: string, v = true) => `<linearGradient id="${id}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="${v ? 1 : 0}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const star = (cx: number, cy: number, r: number, fill: string) => { const pts = Array.from({ length: 8 }, (_, i) => { const a = (Math.PI / 4) * i - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`; }).join(" "); return `<polygon points="${pts}" fill="${fill}"/>`; };
const dunes = (c1: string, c2: string, y = 400) => `<path d="M0 ${y} Q130 ${y - 55} 260 ${y - 10} T512 ${y - 25} V512 H0Z" fill="${c1}"/><path d="M0 ${y + 50} Q170 ${y} 330 ${y + 40} T512 ${y + 30} V512 H0Z" fill="${c2}"/>`;

const art: Record<string, string> = {
  mosque: wrap(`<rect width="512" height="512" fill="url(#g)"/><circle cx="395" cy="120" r="46" fill="${P.gold}" opacity=".9"/>
    ${dunes(P.sand, P.sandD, 410)}
    <g><rect x="150" y="270" width="212" height="150" fill="${P.cream}"/><path d="M178 270 Q256 130 334 270Z" fill="${P.green}"/><rect x="253" y="176" width="6" height="26" fill="${P.gold}"/><circle cx="256" cy="172" r="8" fill="${P.gold}"/>
    <path d="M226 420 V350 Q256 305 286 350 V420Z" fill="${P.teal}"/><rect x="170" y="310" width="30" height="46" rx="15" fill="${P.teal}"/><rect x="312" y="310" width="30" height="46" rx="15" fill="${P.teal}"/>
    <rect x="96" y="210" width="34" height="210" fill="${P.cream}"/><rect x="90" y="250" width="46" height="12" fill="${P.stone}"/><path d="M96 210 L113 160 L130 210Z" fill="${P.green}"/><circle cx="113" cy="154" r="6" fill="${P.gold}"/>
    <rect x="382" y="210" width="34" height="210" fill="${P.cream}"/><rect x="376" y="250" width="46" height="12" fill="${P.stone}"/><path d="M382 210 L399 160 L416 210Z" fill="${P.green}"/><circle cx="399" cy="154" r="6" fill="${P.gold}"/></g>`,
    grad("g", P.sky1, P.sky2)),
  quran: wrap(`<rect width="512" height="512" fill="url(#g)"/>${[[80,90],[430,110],[420,400],[70,380]].map(([x,y])=>star(x!,y!,26,P.gold)).join("")}
    <path d="M110 430 L256 330 L402 430 L380 450 L256 372 L132 450Z" fill="${P.woodD}"/><path d="M256 330 L256 300" stroke="${P.woodD}" stroke-width="16"/>
    <path d="M256 150 Q170 120 86 150 V330 Q170 304 256 336Z" fill="${P.cream}"/><path d="M256 150 Q342 120 426 150 V330 Q342 304 256 336Z" fill="${P.white}"/>
    <path d="M256 150 V336" stroke="${P.stoneD}" stroke-width="4"/>
    ${[185,210,235,260,285].map((y)=>`<path d="M112 ${y-20} Q170 ${y-36} 234 ${y-14}" stroke="${P.stone}" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M278 ${y-14} Q342 ${y-36} 400 ${y-20}" stroke="${P.stone}" stroke-width="6" fill="none" stroke-linecap="round"/>`).join("")}
    <path d="M300 150 V250 L316 236 L332 250 V146Z" fill="${P.green}"/>`, grad("g", P.green, "#0E3B29")),
  crescent: wrap(`<rect width="512" height="512" fill="url(#g)"/>
    <mask id="m"><rect width="512" height="512" fill="#fff"/><circle cx="318" cy="205" r="104" fill="#000"/></mask>
    <circle cx="256" cy="230" r="128" fill="${P.gold}" mask="url(#m)"/>${[[110,90,14],[400,70,10],[430,330,12],[80,300,10],[200,60,8],[350,120,8]].map(([x,y,r])=>star(x!,y!,r!,P.cream)).join("")}
    ${star(352, 190, 22, P.cream)}
    <path d="M0 440 H512 V512 H0Z" fill="#0A1626"/><path d="M60 440 V400 Q60 360 90 360 Q120 360 120 400 V440Z M200 440 V380 Q256 300 312 380 V440Z M390 440 V390 H410 V350 L420 330 L430 350 V390 H450 V440Z" fill="#0A1626"/>`, grad("g", P.navy, P.navyL)),
  wudu: wrap(`<rect width="512" height="512" fill="url(#g)"/>${[...Array(6)].map((_, i) => [...Array(6)].map((_, j) => `<circle cx="${40 + i * 86}" cy="${40 + j * 86}" r="6" fill="${P.sky2}" opacity=".5"/>`).join("")).join("")}
    <ellipse cx="256" cy="430" rx="150" ry="38" fill="${P.stoneD}"/><path d="M106 400 H406 Q400 450 340 462 H172 Q112 450 106 400Z" fill="${P.stone}"/><ellipse cx="256" cy="400" rx="150" ry="30" fill="${P.water}"/>
    <path d="M150 140 Q130 140 130 175 Q130 210 165 215 L175 190 Q158 185 158 172 Q158 150 175 150Z" fill="${P.gold}"/>
    <path d="M170 120 H300 Q330 120 330 160 V250 Q330 290 290 296 H190 Q150 290 150 250 V160 Q150 120 170 120Z" fill="${P.gold}"/><rect x="196" y="100" width="82" height="26" rx="10" fill="${P.sandD}"/>
    <path d="M330 170 L400 150 L406 168 L338 196Z" fill="${P.gold}"/><path d="M400 150 L426 156 L420 174 L404 170Z" fill="${P.gold}"/>
    <path d="M420 172 Q424 300 418 392" stroke="${P.water}" stroke-width="12" fill="none" stroke-linecap="round" opacity=".9"/>${[[408,330],[432,355],[414,372]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="7" fill="${P.water}"/>`).join("")}
    <rect x="170" y="196" width="140" height="10" fill="${P.green}"/>`, grad("g", "#E8F6F3", "#BFE3E0")),
  palm: wrap(`<rect width="512" height="512" fill="url(#g)"/><circle cx="110" cy="110" r="52" fill="${P.gold}"/>${dunes(P.sand, P.sandD, 400)}
    <path d="M250 430 Q236 300 270 190 L292 196 Q262 300 276 430Z" fill="${P.wood}"/>${[0,1,2,3,4,5].map((i)=>`<rect x="244" y="${390-i*38}" width="40" height="7" rx="3" fill="${P.woodD}" opacity=".55" transform="rotate(${-4+i} 264 ${390-i*38})"/>`).join("")}
    ${[-70,-35,0,35,70,105,-105].map((a)=>`<path d="M282 190 Q${282+Math.cos((a-90)*Math.PI/180)*90} ${190+Math.sin((a-90)*Math.PI/180)*90-30} ${282+Math.cos((a-90)*Math.PI/180)*150} ${190+Math.sin((a-90)*Math.PI/180)*150+20} Q${282+Math.cos((a-90)*Math.PI/180)*90} ${190+Math.sin((a-90)*Math.PI/180)*90+10} 282 190Z" fill="${P.green}"/>`).join("")}
    ${[[268,206],[290,214],[278,230],[300,232],[262,226]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="8" ry="13" fill="${P.maroon}"/>`).join("")}`, grad("g", P.sky1, P.sky2)),
  rows: wrap(`<rect width="512" height="512" fill="${P.cream}"/>${[0,1,2].map((r)=>[0,1,2].map((c)=>{const x=40+c*152,y=40+r*152,cols=[P.green,P.teal,P.maroon];const col=cols[(r+c)%3]!;
    return `<g><rect x="${x}" y="${y}" width="132" height="132" rx="8" fill="${col}"/><rect x="${x+8}" y="${y+8}" width="116" height="116" rx="4" fill="none" stroke="${P.gold}" stroke-width="3"/>
    <path d="M${x+36} ${y+112} V${y+64} Q${x+66} ${y+22} ${x+96} ${y+64} V${y+112}Z" fill="${P.cream}" opacity=".95"/><path d="M${x+50} ${y+112} V${y+70} Q${x+66} ${y+46} ${x+82} ${y+70} V${y+112}Z" fill="${col}"/>${star(x+66,y+34,9,P.gold)}</g>`;}).join("")).join("")}`),
  well: wrap(`<rect width="512" height="512" fill="url(#g)"/>${dunes(P.sand, P.sandD, 420)}
    <rect x="136" y="96" width="14" height="260" fill="${P.woodD}"/><rect x="362" y="96" width="14" height="260" fill="${P.woodD}"/><path d="M110 110 L256 40 L402 110 L402 134 L110 134Z" fill="${P.wood}"/><rect x="136" y="150" width="240" height="14" fill="${P.woodD}"/>
    <path d="M256 164 V250" stroke="${P.stoneD}" stroke-width="5"/><path d="M226 250 H286 L278 300 H234Z" fill="${P.wood}"/><ellipse cx="256" cy="250" rx="30" ry="8" fill="${P.water}"/>
    <path d="M100 360 H412 V440 Q256 470 100 440Z" fill="${P.stone}"/><ellipse cx="256" cy="360" rx="156" ry="30" fill="${P.stoneD}"/><ellipse cx="256" cy="362" rx="132" ry="22" fill="${P.water}"/>
    ${[[220,300],[300,308],[262,322]].map(([x,y])=>`<path d="M${x} ${y-9} Q${x+8} ${y+3} ${x} ${y+8} Q${x-8} ${y+3} ${x} ${y-9}Z" fill="${P.water}"/>`).join("")}`, grad("g", P.sky1, P.sky2)),
  kaaba: wrap(`<rect width="512" height="512" fill="url(#g)"/>${[150,198,246].map((r,i)=>`<ellipse cx="256" cy="430" rx="${r*1.6}" ry="${r*.42}" fill="none" stroke="${i%2?P.stone:P.cream}" stroke-width="10" opacity=".8"/>`).join("")}
    <ellipse cx="256" cy="430" rx="150" ry="40" fill="${P.cream}"/>
    <path d="M150 190 L330 170 L330 420 L150 440Z" fill="${P.black}"/><path d="M330 170 L392 192 L392 408 L330 420Z" fill="#2B2B33"/><path d="M150 190 L330 170 L392 192 L212 214Z" fill="#33333D"/>
    <path d="M150 236 L330 216 L330 244 L150 264Z" fill="${P.gold}"/><path d="M330 216 L392 238 L392 262 L330 244Z" fill="#C79A2E"/>
    <rect x="190" y="318" width="52" height="96" rx="4" fill="${P.gold}"/><rect x="198" y="326" width="36" height="80" rx="3" fill="#B0872A"/>`, grad("g", "#F9D9A8", "#E9B77A")),
};

const sheet: string[] = [];
Object.entries(art).forEach(([k, svg], i) => {
  const png = new Resvg(svg, { fitTo: { mode: "width", value: 512 } }).render().asPng();
  writeFileSync(`${OUT}puzzle-${k}.png`, png);
  const uid = svg.replace(/id="(g|m)"/g, `id="$1${i}"`).replace(/url\(#(g|m)\)/g, `url(#$1${i})`);
  sheet.push(`<g transform="translate(${(i % 4) * 400} ${Math.floor(i / 4) * 400}) scale(.78)">${uid.replace(/^<svg[^>]*>/, "<svg viewBox='0 0 512 512' width='512' height='512'>")}</g>`);
});
const sheetSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="800" viewBox="0 0 1600 800"><rect width="1600" height="800" fill="#fff"/>${sheet.join("")}</svg>`;
writeFileSync(new URL("../../data/puzzle-sheet.png", import.meta.url).pathname, new Resvg(sheetSvg).render().asPng());
console.log("วาดแล้ว", Object.keys(art).length, "ภาพ →", OUT);
