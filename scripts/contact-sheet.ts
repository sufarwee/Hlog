// รวมภาพหน้าจอเป็นแผ่นเดียวเพื่อตรวจตา: bun scripts/contact-sheet.ts <โฟลเดอร์ภาพ> <ไฟล์ผลลัพธ์.png> [คำขึ้นต้นชื่อไฟล์ ...] (SW/SH = ขนาดภาพ)
import { Resvg } from "../tools/puzzle-art/node_modules/@resvg/resvg-js";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
const dir = process.argv[2]!, out = process.argv[3]!, pick = process.argv.slice(4);
const files = readdirSync(dir).filter((f) => f.endsWith(".png") && (!pick.length || pick.some((p) => f.startsWith(p)))).sort();
const W = Number(process.env.SW ?? 390), H = Number(process.env.SH ?? 844), cols = Math.min(4, files.length), rows = Math.ceil(files.length / cols);
const cells = files.map((f, i) => `<image href="data:image/png;base64,${readFileSync(dir + "/" + f).toString("base64")}" x="${(i % cols) * (W + 20)}" y="${Math.floor(i / cols) * (H + 20)}" width="${W}" height="${H}" preserveAspectRatio="xMidYMin slice"/>`);
writeFileSync(out, new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="${cols * (W + 20)}" height="${rows * (H + 20)}"><rect width="100%" height="100%" fill="#888"/>${cells.join("")}</svg>`).render().asPng());
console.log(files.join(" "));
