import { defineDynamic, defineInstructions } from "eve/instructions";

import { msToLocal, thaiWeekdayOf } from "../lib/core";
import { formatDate, language } from "../lib/i18n";

// บอกวันและเวลาปัจจุบัน (เวลาไทย) ทุก turn
// โมเดลไม่รู้วันที่ปัจจุบันเอง จึงต้องใช้ค่านี้แปลงคำอย่าง "พรุ่งนี้", "เสาร์นี้" เป็นวันที่จริง
// eve runs a dynamic function before every model call. The memo keyed on the turn keeps one
// timestamp per turn, so the prompt doesn't change between the model calls of a turn.
export default defineDynamic(async (ctx) => {
  const content = await ctx.memo(["current-time", ctx.turn?.id ?? null], () => {
    const { date, time } = msToLocal(Date.now());
    const thai = `ตอนนี้คือวัน${thaiWeekdayOf(date)}ที่ ${date} เวลา ${time} น. (เวลาไทย Asia/Bangkok) ใช้เป็นฐานในการแปลงวันที่ที่ลูกค้าพูดถึง`;
    return language() === "en" ? `${thai}\n(In English: today is ${formatDate(date, "en")}, ${date}, ${time} Bangkok time.)` : thai;
  });
  return defineInstructions({ content });
});
