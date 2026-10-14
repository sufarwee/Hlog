// ให้แต้มแล้วแจ้งผู้ใช้ — กติกา/เพดานอยู่ที่ @hlog/core (points.ts) และ userdata.addPoints
import { epochDay, RULES, type PointReason, type UserData } from "@hlog/core";
import { toast } from "@/lib/toast";

export async function givePoints(ud: UserData, reason: PointReason, ref: string, stars = 0): Promise<number> {
  const got = await ud.addPoints(reason, ref, epochDay(), stars);
  if (got > 0) toast(`+${got} แต้ม · ${RULES[reason].th}`);
  return got;
}
