// การ์ด Flex ให้ลูกค้าเลือกผู้ให้บริการ (หมอ/พนักงาน) จากผลของ tool list_staff
// ปุ่มเป็น postback: กดแล้ว LINE ส่ง webhook กลับมา → line.ts → bot.onAction(SELECT_STAFF_ACTION)

import { ANY_STAFF } from "./core";
import { t } from "./i18n";
import { postbackData } from "./postback";

export const SELECT_STAFF_ACTION = "select_staff";

const ACCENT = "#C2185B";
const ID = /^[a-z0-9_-]{1,40}$/;

/** ผลลัพธ์ของ list_staff ส่วนที่ใช้สร้างการ์ด */
export interface StaffPickerData {
  serviceId: string;
  service: string;
  staff: { id: string; name: string }[];
}

/** ค่าที่ฝังใน postback: "serviceId|staffId" (staffId = id ของคน หรือ "any") */
export function encodeStaffValue(serviceId: string, staffId: string): string {
  return `${serviceId}|${staffId}`;
}

export function decodeStaffValue(value: string | undefined): { serviceId: string; staffId: string } | null {
  const [serviceId, staffId] = (value ?? "").split("|");
  if (!ID.test(serviceId ?? "") || !ID.test(staffId ?? "")) return null;
  return { serviceId, staffId };
}

export async function buildStaffPickerFlex(message: string, data: StaffPickerData) {
  const tx = t();
  const button = async (label: string, staffId: string, displayText: string, style: "primary" | "secondary") => ({
    type: "button",
    style,
    height: "sm",
    margin: "sm",
    ...(style === "primary" ? { color: ACCENT } : {}),
    action: {
      type: "postback",
      // LINE จำกัด label ปุ่มไม่เกิน 40 ตัวอักษร
      label: label.slice(0, 40),
      data: await postbackData(SELECT_STAFF_ACTION, encodeStaffValue(data.serviceId, staffId)),
      displayText,
    },
  });

  const buttons = await Promise.all([
    ...data.staff.map((s) => button(s.name, s.id, tx.askStaff(data.service, s.name), "primary")),
    button(tx.anyone, ANY_STAFF, tx.askAnyone(data.service), "secondary"),
  ]);

  return {
    altText: message.slice(0, 400),
    contents: {
      type: "bubble",
      header: {
        type: "box",
        layout: "vertical",
        backgroundColor: ACCENT,
        paddingAll: "md",
        contents: [
          { type: "text", text: tx.pickStaff, color: "#FFFFFF", weight: "bold", size: "md" },
          { type: "text", text: data.service, color: "#FFFFFFCC", size: "xs", wrap: true },
        ],
      },
      body: {
        type: "box",
        layout: "vertical",
        contents: [
          { type: "text", text: message, wrap: true, size: "sm" },
          { type: "separator", margin: "lg" },
          {
            type: "box",
            layout: "vertical",
            margin: "md",
            contents: buttons,
          },
        ],
      },
    },
  };
}
