// การ์ด Flex สรุปการจอง 2 แบบ:
//   - review:  ก่อนจอง (จาก review_booking) มีปุ่ม "ยืนยันการจอง" / "เปลี่ยนเวลา"
//   - booked:  หลังจองสำเร็จ (จาก book_appointment) เป็นใบยืนยันนัดหมาย
// ข้อความของ agent อยู่ในการ์ดด้วย เพื่อส่งครั้งเดียวด้วย Reply API (ไม่เสีย quota ของ Push)

import { postbackData } from "./postback";

import type { BookingDetails } from "./core";
import { formatDate, t } from "./i18n";
import { encodeSlotValue } from "./slot-flex";

export const CONFIRM_BOOKING_ACTION = "confirm_booking";
export const CHANGE_BOOKING_ACTION = "change_booking";

const ACCENT = "#C2185B";
const SUCCESS = "#2E7D32";

function detailRow(label: string, value: string) {
  return {
    type: "box",
    layout: "baseline",
    spacing: "md",
    margin: "sm",
    contents: [
      { type: "text", text: label, size: "sm", color: "#888888", flex: 2 },
      { type: "text", text: value, size: "sm", color: "#222222", flex: 5, wrap: true, weight: "bold" },
    ],
  };
}

function detailRows(d: BookingDetails) {
  const tx = t();
  return [
    detailRow(tx.rowService, `${d.service} (${tx.minutes(d.durationMinutes)})`),
    ...(d.staffName ? [detailRow(tx.rowStaff, d.staffName)] : []),
    detailRow(tx.rowDate, formatDate(d.date)),
    detailRow(tx.rowTime, tx.timeRange(d.time, d.endTime)),
    detailRow(tx.rowNickname, d.nickname),
    detailRow(tx.rowPhone, d.phoneMasked),
  ];
}

function header(title: string, subtitle: string, color: string) {
  return {
    type: "box",
    layout: "vertical",
    backgroundColor: color,
    paddingAll: "md",
    contents: [
      { type: "text", text: title, color: "#FFFFFF", weight: "bold", size: "md" },
      { type: "text", text: subtitle, color: "#FFFFFFCC", size: "xs" },
    ],
  };
}

/** การ์ดสรุปก่อนจอง พร้อมปุ่มยืนยัน */
export async function buildReviewFlex(message: string, d: BookingDetails) {
  const slot = encodeSlotValue(d.serviceId, d.staffId, d.date, d.time);
  const [confirmData, changeData] = await Promise.all([
    postbackData(CONFIRM_BOOKING_ACTION, slot),
    postbackData(CHANGE_BOOKING_ACTION, slot),
  ]);
  const tx = t();
  return {
    altText: message.slice(0, 400),
    contents: {
      type: "bubble",
      header: header(tx.reviewTitle, tx.reviewSubtitle, ACCENT),
      body: {
        type: "box",
        layout: "vertical",
        contents: [
          { type: "text", text: message, wrap: true, size: "sm" },
          { type: "separator", margin: "lg" },
          { type: "box", layout: "vertical", margin: "lg", contents: detailRows(d) },
        ],
      },
      footer: {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        contents: [
          {
            type: "button",
            style: "primary",
            color: ACCENT,
            action: {
              type: "postback",
              label: tx.confirm,
              data: confirmData,
              displayText: tx.confirmSlot(d.service, d.staffName ? tx.with(d.staffName) : "", formatDate(d.date), d.time),
            },
          },
          {
            type: "button",
            style: "secondary",
            action: {
              type: "postback",
              label: tx.change,
              data: changeData,
              displayText: tx.askChange,
            },
          },
        ],
      },
    },
  };
}

/** ใบยืนยันหลังจองสำเร็จ */
export function buildBookedFlex(message: string, d: BookingDetails) {
  const tx = t();
  return {
    altText: message.slice(0, 400),
    contents: {
      type: "bubble",
      header: header(tx.bookedTitle, d.businessName, SUCCESS),
      body: {
        type: "box",
        layout: "vertical",
        contents: [
          { type: "box", layout: "vertical", contents: detailRows(d) },
          { type: "separator", margin: "lg" },
          { type: "text", text: message, wrap: true, size: "sm", margin: "lg" },
          {
            type: "text",
            text: tx.rescheduleNote(d.businessName, d.contact ?? ""),
            wrap: true,
            size: "xs",
            color: "#888888",
            margin: "md",
          },
        ],
      },
    },
  };
}
