import { kvGet } from "./kv";
export interface Coords { lat: number; lng: number }
export const getSavedCoords = () => kvGet<Coords | null>("coords", null);
// พรีวิวเว็บ: ใช้พิกัดกรุงเทพฯ แทนการขอตำแหน่ง (เว็บจริงไม่ใช้ตัวนี้)
export const requestCoarseCoords = async (): Promise<Coords | null> => ({ lat: 13.75, lng: 100.5 });
