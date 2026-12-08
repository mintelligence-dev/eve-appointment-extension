/**
 * The words the LINE cards and the channel use, in the mount's `language` ("th" by default, or "en").
 * The text a card button sends to the agent follows the same language, so the model keeps answering
 * in it.
 */

import extension from "../extension";
import { thaiWeekdayOf } from "./core";

export type Language = "th" | "en";

export function language(): Language {
  return extension.config.language === "en" ? "en" : "th";
}

const THAI_MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const EN_WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** "พฤหัสบดี 11 ธ.ค." or "Thu 11 Dec", from a YYYY-MM-DD date. */
export function formatDate(date: string, lang: Language = language()): string {
  const [y, m, d] = date.split("-").map(Number);
  if (lang === "en") {
    const weekday = EN_WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
    return `${weekday} ${d} ${EN_MONTHS[m - 1]}`;
  }
  return `${thaiWeekdayOf(date)} ${d} ${THAI_MONTHS[m - 1]}`;
}

const TEXT = {
  th: {
    minutes: (n: number) => `${n} นาที`,
    time: (t: string) => `${t} น.`,
    timeRange: (a: string, b: string) => `${a}–${b} น.`,
    with: (name: string) => ` กับ${name}`,
    // Cards
    pickTime: "เลือกเวลานัด",
    moreTimes: "ยังมีเวลาอื่นอีก พิมพ์บอกช่วงที่สะดวกได้เลยค่ะ",
    partOfDay: { morning: "ช่วงเช้า", afternoon: "ช่วงบ่าย", evening: "ช่วงเย็น" },
    addToCalendar: "เพิ่มลง Google Calendar",
    pickStaff: "เลือกผู้ให้บริการ",
    anyone: "ใครก็ได้ที่ว่าง",
    reviewTitle: "ตรวจสอบการจอง",
    reviewSubtitle: "กรุณาตรวจสอบรายละเอียดก่อนยืนยัน",
    confirm: "ยืนยันการจอง",
    change: "เปลี่ยนวันเวลา",
    bookedTitle: "จองคิวสำเร็จ ✓",
    rowService: "บริการ",
    rowStaff: "ผู้ให้บริการ",
    rowDate: "วัน",
    rowTime: "เวลา",
    rowNickname: "ชื่อเล่น",
    rowPhone: "เบอร์โทร",
    rescheduleNote: (shop: string, contact: string) =>
      `หากต้องการเลื่อนหรือยกเลิกนัด กรุณาติดต่อ${shop}${contact ? ` ${contact}` : ""}`,
    // What a tap says, in the chat and to the agent
    askStaff: (service: string, staff: string) => `ขอ${service}กับ${staff}`,
    askAnyone: (service: string) => `ขอ${service} ใครก็ได้ที่ว่าง`,
    askSlot: (service: string, withStaff: string, date: string, time: string) =>
      `ขอจอง${service}${withStaff} ${date} เวลา ${time} น.`,
    confirmSlot: (service: string, withStaff: string, date: string, time: string) =>
      `ยืนยันการจอง${service}${withStaff} ${date} เวลา ${time} น.`,
    askChange: "ขอเปลี่ยนวันเวลานัดค่ะ",
    cleared: "ล้างประวัติการสนทนาแล้วค่ะ เริ่มคุยใหม่ได้เลยนะคะ",
    failed: "ขออภัยค่ะ ตอนนี้ระบบขัดข้องชั่วคราว รบกวนส่งข้อความอีกครั้งในอีกสักครู่นะคะ",
  },
  en: {
    minutes: (n: number) => `${n} min`,
    time: (t: string) => t,
    timeRange: (a: string, b: string) => `${a}–${b}`,
    with: (name: string) => ` with ${name}`,
    pickTime: "Pick a time",
    moreTimes: "More times are available. Just tell me what suits you.",
    partOfDay: { morning: "Morning", afternoon: "Afternoon", evening: "Evening" },
    addToCalendar: "Add to Google Calendar",
    pickStaff: "Who would you like?",
    anyone: "Anyone available",
    reviewTitle: "Review your booking",
    reviewSubtitle: "Please check the details before you confirm",
    confirm: "Confirm booking",
    change: "Change date or time",
    bookedTitle: "You're booked ✓",
    rowService: "Service",
    rowStaff: "With",
    rowDate: "Date",
    rowTime: "Time",
    rowNickname: "Name",
    rowPhone: "Phone",
    rescheduleNote: (shop: string, contact: string) =>
      `To move or cancel this appointment, please contact ${shop}${contact ? ` ${contact}` : ""}.`,
    askStaff: (service: string, staff: string) => `I'd like ${service} with ${staff}`,
    askAnyone: (service: string) => `I'd like ${service}, anyone available`,
    askSlot: (service: string, withStaff: string, date: string, time: string) =>
      `I'd like to book ${service}${withStaff} on ${date} at ${time}`,
    confirmSlot: (service: string, withStaff: string, date: string, time: string) =>
      `I confirm the booking: ${service}${withStaff} on ${date} at ${time}`,
    askChange: "I'd like to change the date or time",
    cleared: "Done, I've cleared our chat. We can start again whenever you like.",
    failed: "Sorry, I'm having trouble right now. Please send your message again in a moment.",
  },
} as const;

export function t(lang: Language = language()) {
  return TEXT[lang];
}
