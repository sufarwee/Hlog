// โหลด sql.js (wasm) สำหรับพรีวิวเว็บเท่านั้น — เว็บจริงของ Hlog คือ Astro · ใช้ร่วมกันระหว่าง HadithProvider และ UserDataProvider
const SQLJS = "https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/";
let p: Promise<any> | null = null;
export function loadSqlJs(): Promise<any> {
  p ??= (async () => {
    await new Promise<void>((ok, fail) => { const s = document.createElement("script"); s.src = SQLJS + "sql-wasm.js"; s.onload = () => ok(); s.onerror = fail; document.head.appendChild(s); });
    return (window as any).initSqlJs({ locateFile: (f: string) => SQLJS + f });
  })();
  return p;
}
