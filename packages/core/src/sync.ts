// กติกา sync ข้อมูลผู้ใช้ — ใช้ร่วมกันทั้งแอป (ฝั่งส่ง/รับ) และ API (ฝั่งตรวจ/รวม) · เอกสาร: docs/design/sync.md

/** id แบบ deterministic: สองเครื่องที่สร้างรายการเดียวกันได้ id เดียวกัน → ไม่ซ้ำ ไม่ต้องมี unique index */
export const syncIds = {
  bookmark: (hadithId: number) => `h${hadithId}`,
  vault: (vocabId: number) => `v${vocabId}`,
  slot: (slotNo: number) => `s${slotNo}`,
  progress: (game: string, levelId: string) => `${game}:${levelId}`,
};

export interface SyncMeta {
  id: string;
  updatedAt: number;          // epoch ms ฝั่งแอป
  deletedAt?: number | null;  // soft delete
}

/** last-write-wins: เสมอกัน → ฝั่งที่เข้ามาใหม่ชนะ (idempotent เมื่อส่งซ้ำ) */
export function incomingWins(existing: { updatedAt: number } | null | undefined, incoming: { updatedAt: number }): boolean {
  return !existing || incoming.updatedAt >= existing.updatedAt;
}

/** กันนาฬิกาเครื่องผู้ใช้เดินเร็ว (ถ้าไม่ clamp แถวนั้นจะชนะทุกครั้งตลอดไป) */
export const MAX_CLOCK_SKEW_MS = 60_000;
export function clampUpdatedAt(updatedAt: number, serverNow: number): number {
  return Math.min(Math.max(0, updatedAt), serverNow + MAX_CLOCK_SKEW_MS);
}

/** ข้อจำกัดต่อคำขอ — D1 ฟรี: ผูกพารามิเตอร์ได้ ≤100/คำสั่ง และ ≤50 คำสั่ง/คำขอ */
export const SYNC_LIMITS = {
  maxChangesPerRequest: 100,
  maxEventsPerRequest: 200,
  maxBoundParams: 100,
  maxPullPerTable: 200,
} as const;

/** แบ่งแถวเป็นก้อนที่ไม่เกินจำนวนพารามิเตอร์ของ D1 (rows × columns ≤ 100) */
export function chunkByParams<T>(rows: readonly T[], columns: number, maxParams: number = SYNC_LIMITS.maxBoundParams): T[][] {
  const per = Math.max(1, Math.floor(maxParams / columns));
  const out: T[][] = [];
  for (let i = 0; i < rows.length; i += per) out.push(rows.slice(i, i + per));
  return out;
}

export type SyncTable = "folders" | "bookmarks" | "vault" | "slots" | "progress";

export interface SyncRequest {
  since: number;   // cursor จาก server ครั้งก่อน (0 = ดึงทั้งหมด)
  changes: Partial<Record<SyncTable, Array<SyncMeta & Record<string, unknown>>>> & { events?: Array<Record<string, unknown>> };
}
export interface SyncResponse {
  cursor: number;                                  // เก็บไว้ส่งเป็น since ครั้งหน้า
  more: boolean;                                   // true = ยังมีให้ดึงอีก → เรียกซ้ำด้วย cursor ใหม่
  changes: Partial<Record<SyncTable, Array<SyncMeta & Record<string, unknown>>>>;
  rejected: Array<{ table: string; id: string; reason: string }>;
}
