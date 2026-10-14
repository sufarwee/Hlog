// id ของหะดีษที่คงที่ข้ามทุก bundle (ห้ามเปลี่ยนสูตรหลังปล่อยแอป — bookmark ของผู้ใช้อ้าง id นี้)
export const COLLECTION_CODE = { bukhari: 1, muslim: 2, abudawud: 3, tirmidhi: 4, nasai: 5, ibnmajah: 6, hadeethenc: 9 } as const;
export type CollectionId = keyof typeof COLLECTION_CODE;

/** "402.2" → 1_000_000_0 + 402*100 + 2 · เลขย่อยได้ถึง .99 */
export function hadithId(collection: CollectionId, no: string | number): number {
  const [i, d = "0"] = String(no).split(".");
  const intPart = Number(i), sub = Number(d);
  if (!Number.isInteger(intPart) || intPart < 0 || !Number.isInteger(sub) || sub > 99) throw new Error(`bad hadith number: ${collection} ${no}`);
  return COLLECTION_CODE[collection] * 10_000_000 + intPart * 100 + sub;
}
