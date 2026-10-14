// เว็บพรีวิว: ไม่มี DB เนทีฟให้ ATTACH — แสดงข้อความแทน
import React from "react";
import { Card, T } from "@/components/ui";
export function PacksCard() {
  return (<Card style={{ gap: 6 }}><T weight="700">ข้อมูลเสริม</T><T size={14} muted>ดาวน์โหลดหะดีษครบทุกบทและอังกฤษครบทุกบทได้ในแอปมือถือ</T></Card>);
}
