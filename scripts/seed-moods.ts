// อารมณ์ → หะดีษ แบบ "มีคนคัด" (D-023)
// 1) จัดอันดับผู้สมัคร: ชื่อเรื่องอังกฤษตรง keywords_title = 3 · ข้อคิด (hints) ตรง keywords_hint = 1 · อยู่ในหมวด topics = 0.5
// 2) เขียน/อัปเดต data/review/moods.md (checkbox) — ของที่เจ้าของติ๊ก [x] ไว้แล้วจะถูกเก็บไว้เสมอ
// 3) ใช้จริง: ถ้าอารมณ์นั้นมีติ๊ก → ใช้เฉพาะที่ติ๊ก (approved) · ยังไม่ติ๊กเลย → ใช้ชั่วคราวเฉพาะคะแนน ≥3 (ชื่อเรื่องตรง)
// รัน: bun scripts/seed-moods.ts
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { openMaster } from "./lib/master";

const root = new URL("../", import.meta.url).pathname;
const seed = JSON.parse(readFileSync(root + "data/seed/moods.json", "utf8"));
const REVIEW = root + "data/review/moods.md";
mkdirSync(root + "data/review", { recursive: true });

// อ่านของที่ติ๊กไว้: บรรทัดรูปแบบ "- [x] <hadith_id> …" ใต้หัวข้อ "## <emoji> … (slug)"
const approved = new Map<string, Set<number>>();
if (existsSync(REVIEW)) {
  let cur = "";
  for (const line of readFileSync(REVIEW, "utf8").split("\n")) {
    const h = line.match(/^## .*\((\w+)\)/); if (h) { cur = h[1]!; continue; }
    const c = line.match(/^- \[[xX]\] (\d+)/); if (c && cur) (approved.get(cur) ?? approved.set(cur, new Set()).get(cur)!).add(Number(c[1]));
  }
}

const strip = (s: string) => s
  .replace(/\((?:[^()]*\b(?:peace|blessings?|pleased|mercy) (?:be |of Allah|upon|with)[^()]*)\)/gi, " ")
  .replace(/\b(?:may Allah(?:'s)? (?:be pleased with|have mercy on|bless|exalt)[^.,;:)]*|peace be upon him|ﷺ|PBUH)/gi, " ");

const db = openMaster();
db.exec(`delete from mood_picks; delete from mood_topics; delete from moods; delete from hadith_topics where topic_id in (select id from topics where source_id='hlog-curation');
         delete from topics where source_id='hlog-curation'; delete from sources where id='hlog-curation';`);
db.query(`insert into sources (id,name,url,license,attribution,version,approved_by,fetched_at) values ('hlog-curation','Hlog curation','https://hlog.app','—','Mood selection by Hlog',?,?,?)`)
  .run("1", [...approved.values()].some((s) => s.size) ? "owner (data/review/moods.md)" : null, Date.now());
const rows = db.query(`select h.id, h.ref_label ref, en.title t_en, th.title t_th, coalesce(e.hints,'') hints,
    (select group_concat(topic_id) from hadith_topics where hadith_id=h.id) topics
  from hadiths h join translations en on en.hadith_id=h.id and en.lang='en'
  left join translations th on th.hadith_id=h.id and th.lang='th'
  left join explanations e on e.hadith_id=h.id and e.lang='en'
  where h.grade not in ('daif','mawdu')`).all() as any[];

const out = ["# คัดหะดีษตามอารมณ์ — ติ๊ก [x] บทที่เหมาะ แล้วรัน `bun scripts/seed-moods.ts`",
  "", "> แอปจะใช้ **เฉพาะบทที่ติ๊ก** ถ้าอารมณ์นั้นมีอย่างน้อย 1 ติ๊ก · ถ้ายังไม่ติ๊กเลย ใช้ชั่วคราวเฉพาะบทที่ชื่อเรื่องตรง (คะแนน ≥3)",
  "> ★ = มีคำแปลไทย · 🤖 = Claude อ่านแล้วคัดให้ (ใช้อยู่ตอนนี้จนกว่าคุณจะติ๊ก) · คะแนน: ชื่อเรื่องตรง 3, ข้อคิดตรง 1, หมวดตรง 0.5 · เกรดอ่อน/ปลอมถูกตัดออกแล้ว", ""];
const summary: string[] = [];
db.transaction(() => {
  seed.moods.forEach((m: any, i: number) => {
    const moodId = i + 1, topicId = 900000 + moodId;
    db.query("insert into moods (id,slug,emoji,name_en,name_th,comfort_th,comfort_en,sort) values (?,?,?,?,?,?,?,?)").run(moodId, m.slug, m.emoji, m.en, m.th, m.comfort_th ?? null, m.comfort_en ?? null, i + 1);
    db.query("insert into topics (id,slug,parent_id,name_en,name_th,name_ar,is_universal,source_id,sort) values (?,?,null,?,?,null,1,'hlog-curation',?)").run(topicId, `mood-${m.slug}`, m.en, m.th, topicId);
    db.query("insert into mood_topics (mood_id,topic_id,weight) values (?,?,1.0)").run(moodId, topicId);
    const reT = new RegExp(m.keywords_title, "i"), reH = new RegExp(m.keywords_hint, "i"), tops = new Set<number>(m.topics);
    const scored = rows.map((r) => {
      let s = 0;
      if (reT.test(strip(r.t_en ?? ""))) s += 3;
      if (reH.test(strip(r.hints))) s += 1;
      if (String(r.topics ?? "").split(",").some((t: string) => tops.has(Number(t)))) s += 0.5;
      return { ...r, s };
    }).filter((r) => r.s >= 1).sort((a, b) => b.s - a.s || (b.t_th ? 1 : 0) - (a.t_th ? 1 : 0)).slice(0, 60);
    const ok = approved.get(m.slug) ?? new Set<number>();
    // ลำดับ: เจ้าของติ๊ก [x] > Claude คัดให้ (claude_suggested, ยังไม่ผ่านเจ้าของ) > ชื่อเรื่องตรงอัตโนมัติ
    const suggested: number[] = (m.claude_suggested ?? []).filter((id: number) => rows.some((r) => r.id === id));
    const use = ok.size ? [...ok] : suggested.length ? suggested : scored.filter((r) => r.s >= 3).map((r) => r.id);
    const mode = ok.size ? "ตามที่เจ้าของติ๊ก" : suggested.length ? "Claude คัดให้ (รอเจ้าของยืนยัน)" : "ชั่วคราว (ชื่อเรื่องตรง)";
    for (const id of use) db.query("insert or ignore into hadith_topics (hadith_id,topic_id,weight) values (?,?,1.0)").run(id, topicId);
    const thUse = use.filter((id) => rows.find((r) => r.id === id)?.t_th).length;
    summary.push(`${m.emoji} ${m.th}: ใช้ ${use.length} บท (ไทย ${thUse}) — ${mode}`);
    out.push(`## ${m.emoji} ${m.th} (${m.slug})`, "");
    const listed = new Set<number>();
    const sug = new Set(suggested);
    const ordered = [...scored.filter((r) => sug.has(r.id)), ...rows.filter((r) => sug.has(r.id) && !scored.some((x) => x.id === r.id)).map((r) => ({ ...r, s: 0 })), ...scored.filter((r) => !sug.has(r.id))];
    for (const r of ordered) { if (listed.has(r.id)) continue; listed.add(r.id); out.push(`- [${ok.has(r.id) ? "x" : " "}] ${r.id} ${r.t_th ? "★" : " "}${sug.has(r.id) ? "🤖" : ""} **${(r.t_th ?? r.t_en ?? "").slice(0, 110)}** — _${(r.t_en ?? "").slice(0, 90)}_ · ${r.ref} · คะแนน ${r.s}`); }
    for (const id of ok) if (!listed.has(id)) out.push(`- [x] ${id} (ติ๊กไว้เดิม)`);
    out.push("");
  });
})();
writeFileSync(REVIEW, out.join("\n"));
console.log(summary.join("\n")); console.log(`\nไฟล์ให้ติ๊ก: data/review/moods.md`);
