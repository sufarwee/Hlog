// เว็บพรีวิว: ไม่รองรับการดาวน์โหลด pack (ใช้ได้ในแอปมือถือ)
import { installable as installableCore, PACKS } from "@hlog/core";
export const supported = false;
export { PACKS };
export const getInstalled = async (): Promise<string[]> => [];
export const installable = installableCore;
export async function installPack(): Promise<void> { throw new Error("ใช้ได้ในแอปมือถือเท่านั้น"); }
