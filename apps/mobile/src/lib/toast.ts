// ข้อความเล็กลอยชั่วคราว (เช่น "+10 แต้ม") — ตัวเรียกใช้จากที่ไหนก็ได้ · ToastHost แสดงผลที่ราก
type Listener = (msg: string) => void;
const ls = new Set<Listener>();
export const onToast = (l: Listener) => { ls.add(l); return () => { ls.delete(l); }; };
export const toast = (msg: string) => ls.forEach((l) => l(msg));
