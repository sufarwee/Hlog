// dev: wrangler dev บนเครื่อง · มือถือจริงต้องใช้ IP ของเครื่อง เช่น EXPO_PUBLIC_API_URL=http://192.168.1.20:8787
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8787";
// ที่เก็บ pack ข้อมูลเสริม: ปกติคือ API /bundle (R2) · ทดสอบในเครื่อง: bun scripts/serve-bundles.ts แล้วตั้ง EXPO_PUBLIC_BUNDLE_URL
export const BUNDLE_URL = process.env.EXPO_PUBLIC_BUNDLE_URL ?? `${API_URL}/bundle`;
