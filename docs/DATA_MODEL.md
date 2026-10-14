# DATA_MODEL — โครงสร้างข้อมูล (source of truth ของ schema ก่อนมีโค้ด)

> สถานะ: 🟡 ร่าง รอ confirm · อัปเดต 2026-10-14 · decisions: D-005, D-007
> หลัก: **สร้างทุกตารางตั้งแต่เฟส 1 แม้ยังว่าง** จะได้ไม่ migrate ใหญ่ · เมื่อมี Drizzle schema แล้ว ไฟล์นี้เป็นคำอธิบาย ไม่ใช่ตัว schema

## กลุ่ม A — ข้อมูลสาธารณะ (immutable จาก client, bundle เป็น SQLite)

### hadiths — ต้นฉบับ ห้ามแก้
| field | type | หมายเหตุ |
|---|---|---|
| id | int PK | |
| collection | text | `bukhari` `muslim` `abudawud` `tirmidhi` `nasai` `ibnmajah` … |
| book_no, hadith_no | int | เลขตามแหล่ง |
| ref_label | text | "Sahih Muslim 1:2" สำหรับแสดง |
| text_ar | text | เต็ม (sanad+matn) |
| sanad_ar, matn_ar | text | แยกตั้งแต่ import (ถ้าแหล่งแยกให้; ถ้าไม่ = null แล้วค่อยเติม) |
| text_en | text | คำแปลอังกฤษจากแหล่ง |
| grade | text | `sahih` `hasan` `daif` `mawdu` `unknown` |
| grader | text | ใครให้เกรด (เช่น Al-Albani) |
| source, source_url | text | `sunnah.com` / `fawazahmed0` |
| audio_url | text null | เสียงอ่าน (เฟส 2) |
| word_count, is_short | int, bool | ใช้เลือก motto/แจ้งเตือน |
| bundle_version | int | ใช้ delta |

### hadith_grades — เกรดจากผู้ตรวจหลายคน (ต่อบท) ✅ ตรวจกับข้อมูลจริง (fawazahmed0)
| field | type | หมายเหตุ |
|---|---|---|
| hadith_id | FK | |
| grader | text | ชื่อผู้ตรวจ เช่น "Al-Albani" (หรือ `compilation` = ธรรมเนียมของคัมภีร์ สำหรับ Bukhari/Muslim ที่ต้นทางไม่ระบุรายบท) |
| grade | text | ค่าตามต้นทาง (เก็บสตริงเดิม) + `grade_norm` (`sahih` `hasan` `daif` `mawdu` `unknown`) |
| source | text | แหล่งข้อมูล |
- `hadiths.grade` = ค่าที่แสดงเดี่ยวๆ ในหน้าอ่าน เลือกตาม**ลำดับผู้ตรวจที่เจ้าของกำหนด** (Q7) — ผมไม่เลือกเอง · ถ้ามีผู้ตรวจหลายคนไม่ตรงกัน ให้ UI แสดง "ผู้รู้ให้เกรดต่างกัน" แล้วเปิดดูรายคนได้

### translations — คำแปลภาษาที่ 3 (หลายแถวต่อบทได้)
| field | type | หมายเหตุ |
|---|---|---|
| id | int PK | |
| hadith_id | FK | |
| lang | text | `th` `lo` `vi` `my` `km` `zh` `ja` `ms` `id` |
| text | text | |
| source_type | text | `book` `scholar` `user` `api` `ai` |
| source_ref | text | ชื่อหนังสือ+หน้า / ชื่อผู้รู้ / user_id / ชื่อ API |
| source_version, source_id | text | เวอร์ชันและ id ต้นทาง (hadeethenc บังคับให้เก็บเลขเวอร์ชัน) |
| attribution_text | text | ข้อความอ้างอิงต้นทางตามที่ให้มา เช่น "บันทึกโดย อัล-บุคอรีย์ และมุสลิม" — ห้ามแก้ |
| status | text | `draft` `community` `verified` |
| verified_by, verified_at | | |
| is_primary | bool | คำแปลหลักของภาษานั้น (1 แถวต่อ hadith+lang) |
| disclaimer_level | text | `none` (verified) / `soft` (book/scholar ยังไม่ตรวจ) / `strong` (user/ai/api) — UI บังคับแสดง |

### explanations — คำอธิบายหะดีษ (ชัรห์) ✅ D-017
| field | type | หมายเหตุ |
|---|---|---|
| id | int PK | |
| hadith_id | FK | |
| lang | text | ภาษาที่เขียน (`ar` `en` `th` …) |
| text | text | ข้อความคำอธิบาย (ย่อ/สรุปจากแหล่ง ไม่ใช่ทั้งเล่ม) |
| scholar | text | ชื่อผู้รู้ (ต้องมี) |
| work | text | ชื่อหนังสือ/ชุดบรรยาย (ต้องมี) |
| ref_page | text | เล่ม/หน้า/ลิงก์ (ต้องมี) |
| source_type | text | `book` `scholar_site` `translation` — **ไม่มี `ai`** |
| status | text | `draft` `reviewed` `verified` — แสดงใน UI เฉพาะ `reviewed`/`verified` |
| reviewed_by, reviewed_at | | |
- เฟส 1: สร้างตารางว่างไว้ + UI พร้อมซ่อนเมื่อไม่มีข้อมูล · เติมข้อมูลเมื่อเจ้าของอนุมัติแหล่ง (SOURCES.md)

### topics / hadith_topics
- `topics(id, slug, name_en, name_th, parent_id, is_universal, sort)` — `is_universal` = เหมาะกับ non-Muslim (ความอดทน, ซื่อสัตย์, เมตตา…)
- `hadith_topics(hadith_id, topic_id, weight)`

### moods / mood_topics
- `moods(id, slug, emoji, name_en, name_th, sort)` — เริ่ม 6: stressed, angry, sad, discouraged, grateful, calm
- `mood_topics(mood_id, topic_id, weight)` — กฎแนะนำเฟส 1

### vocab / vocab_meanings / hadith_vocab
- `vocab(id, word_ar, word_en, root_ar null, translit, pos)`
- `vocab_meanings(vocab_id, lang, meaning)`
- `hadith_vocab(hadith_id, vocab_id, pos_ar, pos_en)` — ตำแหน่งคำในข้อความ สำหรับ tap-to-translate (เฟส 2) · เฟส 1 ใส่เฉพาะคำที่ใช้ flashcard

### puzzles
- `puzzles(id, image_key, grid, title_en, title_th, hadith_id, topic_id, age_group, sort)`

### bundle_meta
- `bundle_meta(version, built_at, counts jsonb)` — ไว้เช็ค delta

## กลุ่ม B — ข้อมูลผู้ใช้ (Cloudflare D1 · เขียน/อ่านผ่าน Hono `/me/*` เท่านั้น · แอป cache ใน SQLite local แล้ว batch sync)

| ตาราง | field หลัก | ใช้ใน |
|---|---|---|
| profiles | user_id PK, display_name, ui_lang, local_lang, open_mode (`random`/`mood`), tz, lat, lng, created_at | ทุกที่ |
| folders | id, user_id, name, kind (`hadith`/`vocab`), sort | bookmark, vault |
| bookmarks | id, user_id, hadith_id, folder_id null, note, created_at | bookmark |
| vault | id, user_id, vocab_id, folder_id null, note, srs_due, srs_interval, srs_ease, srs_reps, created_at | flashcard |
| notify_slots | id, user_id, slot_no 1-5, time_local "HH:mm", label (`fajr`…`custom`), enabled | แจ้งเตือน |
| user_events | id, user_id, type, ref_id, meta jsonb, at | **บันทึกทุก action** → streak/XP/tree เฟส 2 |
| game_progress | id, user_id, game (`quiz`/`puzzle`/`crossword`), level_id, score, best, completed_at | เกม |
| daily_motto_seen | user_id, date, hadith_id | กันซ้ำ motto |

`user_events.type`: `open` `read` `reveal_translation` `bookmark` `vault_add` `flashcard_review` `quiz_answer` `puzzle_done` `share` `notify_tap`

## กลุ่ม C — จองไว้ เฟส 2+ (สร้างว่างได้ หรือจอง namespace)
- `translation_votes(translation_id, user_id, vote)` · `contributors(user_id, role, verified_langs)`
- `media(id, hadith_id, provider, video_id, sub_type verified/auto, reported_count, status)`
- `hadiths.embedding vector(1024)` (เพิ่ม column ทีหลังได้)
- schema `ebook.*`: books, chapters, chunks, licenses, purchases, highlights
- `ads_config`, `subscriptions`

## กฎทั่วไป
- ทุก text ที่เป็นภาษา มี `lang` หรือ suffix `_ar/_en/_th`
- เวลาเก็บ UTC, เวลาแจ้งเตือนเก็บ local string + tz
- id ของข้อมูลสาธารณะเป็น int คงที่ข้าม bundle (ห้าม reassign)
- ไม่มี write path จาก client ไปกลุ่ม A — ทุกอย่างผ่าน scripts/admin เท่านั้น
