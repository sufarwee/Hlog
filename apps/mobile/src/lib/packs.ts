// ดาวน์โหลด + ติดตั้ง pack ข้อมูลเสริม (มือถือ) · ตรรกะรวมข้อมูลอยู่ @hlog/core/packs (ทดสอบกับ DB จริงแล้ว)
// ⚠ ส่วนไฟล์/ATTACH เขียนตามเอกสาร Expo SDK 57 แต่ยังไม่ได้ทดสอบบนเครื่องจริง (ไม่มี emulator) — ถ้าพังจะแสดงข้อความผิดพลาดในการ์ด ไม่ทำลายข้อมูลเดิม
import { File, FileMode, Paths } from "expo-file-system";
import * as SQLite from "expo-sqlite";
import { Gunzip } from "fflate";
import { installable as installableCore, mergeAttachedPack, PACKS } from "@hlog/core";
import { BUNDLE_URL } from "@/lib/config";
import { kvGet, kvSet } from "@/lib/kv";

const KEY = "packs:installed";
export const supported = true;
export { PACKS };
export const getInstalled = () => kvGet<string[]>(KEY, []);
export const installable = installableCore;

interface Entry { name: string; file: string; gzBytes: number }

export async function installPack(db: SQLite.SQLiteDatabase, id: string, onProgress: (pct: number, label: string) => void): Promise<void> {
  const installed = await getInstalled();
  const info = PACKS.find((p) => p.id === id);
  if (!info) throw new Error("ไม่รู้จัก pack นี้");
  if (!info.requires.every((r) => installed.includes(r))) throw new Error("ต้องติดตั้งชุดที่จำเป็นก่อน");

  onProgress(0, "เช็ครายการข้อมูล…");
  const latest = await (await fetch(`${BUNDLE_URL}/latest.json`)).json() as { packs: Entry[] };
  const entry = latest.packs.find((p) => p.name === id);
  if (!entry) throw new Error("ยังไม่มีข้อมูลชุดนี้บนเซิร์ฟเวอร์");

  const gz = new File(Paths.cache, entry.file);
  if (gz.exists) gz.delete();
  const task = File.createDownloadTask(`${BUNDLE_URL}/${entry.file}`, gz, {
    onProgress: ({ bytesWritten, totalBytes }) => onProgress(Math.min(70, Math.round((bytesWritten / (totalBytes > 0 ? totalBytes : entry.gzBytes)) * 70)), "กำลังดาวน์โหลด…"),
  });
  const got = await task.downloadAsync();
  if (!got) throw new Error("ดาวน์โหลดไม่สำเร็จ");
  const bytesGz = await gz.bytes();
  if (bytesGz.length !== entry.gzBytes) { gz.delete(); throw new Error("ไฟล์ที่ได้ไม่ครบ ลองใหม่อีกครั้ง"); }

  onProgress(72, "กำลังแตกไฟล์…");
  const dir = SQLite.defaultDatabaseDirectory.replace(/^file:\/\//, "").replace(/\/$/, "");
  const target = new File(`file://${dir}`, `pack-${id}.db`);
  if (target.exists) target.delete();
  target.create();
  // แตกไฟล์เป็นช่วงแล้วเขียนต่อท้ายทีละก้อน (ไม่ถือไฟล์ที่แตกแล้วทั้งก้อนในหน่วยความจำ) และคืนเธรดให้ UI ทุกก้อน — เดิม gunzipSync ทำให้หน้าจอค้าง (audit P1)
  const handle = target.open(FileMode.Append);
  try {
    const gun = new Gunzip((chunk) => handle.writeBytes(chunk));
    const STEP = 256 * 1024;
    for (let i = 0; i < bytesGz.length; i += STEP) {
      gun.push(bytesGz.subarray(i, i + STEP), i + STEP >= bytesGz.length);
      if ((i / STEP) % 4 === 0) { onProgress(72 + Math.round((i / bytesGz.length) * 8), "กำลังแตกไฟล์…"); await new Promise<void>((r) => setTimeout(r, 0)); }
    }
  } finally { handle.close(); gz.delete(); }

  try {
    onProgress(80, "กำลังรวมข้อมูล…");
    await db.execAsync(`ATTACH DATABASE '${dir}/pack-${id}.db' AS pack`);          // path มาจากระบบ ไม่ใช่จากผู้ใช้
    try {
      await db.withTransactionAsync(() => mergeAttachedPack((sql) => db.execAsync(sql), (sql) => db.getAllAsync(sql)).then(() => undefined));
    } finally { await db.execAsync("DETACH DATABASE pack"); }
  } finally { if (target.exists) target.delete(); }

  await kvSet(KEY, [...installed, id]);
  onProgress(100, "เสร็จแล้ว");
}
