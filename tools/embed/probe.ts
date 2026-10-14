import { pipeline } from "@huggingface/transformers";
const t0 = Date.now();
const embed = await pipeline("feature-extraction", "Xenova/multilingual-e5-small", { dtype: "q8" });
console.log("โหลดโมเดล", Date.now() - t0, "ms");
const texts = ["query: someone who feels angry and needs to calm down", "passage: The strong man is not the one who can overpower others; rather, the strong man is the one who controls himself when angry",
  "passage: Every intoxicant is Khamr and every intoxicant is prohibited", "passage: ผู้ที่แข็งแรงคือผู้ที่ควบคุมตัวเองได้ในยามโกรธ"];
const out = await embed(texts, { pooling: "mean", normalize: true });
const v = out.tolist() as number[][];
const cos = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i]!, 0);
console.log("โกรธ ↔ บทควบคุมโกรธ (EN):", cos(v[0]!, v[1]!).toFixed(3));
console.log("โกรธ ↔ บทเรื่องสุรา      :", cos(v[0]!, v[2]!).toFixed(3));
console.log("โกรธ ↔ บทควบคุมโกรธ (TH):", cos(v[0]!, v[3]!).toFixed(3));
