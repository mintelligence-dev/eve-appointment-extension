// การ์ด Flex ให้ลูกค้าเลือกผู้ให้บริการ (หมอ/พนักงาน) จากผลของ tool list_staff
// ปุ่มเป็น postback: กดแล้ว LINE ส่ง webhook กลับมา → line.ts → bot.onAction(SELECT_STAFF_ACTION)

import { ANY_STAFF } from "./core";
import { t } from "./i18n";
import { ACCENT, ACCENT_SOFT, INK, LINE_COLOR, MUTED, header } from "./theme";
import { postbackData } from "./postback";

export const SELECT_STAFF_ACTION = "select_staff";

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

/** A list of people to pick from, then "anyone available". Each row is one tap. */
export async function buildStaffPickerFlex(message: string, data: StaffPickerData) {
  const tx = t();
  const item = async (label: string, staffId: string, displayText: string, strong: boolean) => ({
    type: "box",
    layout: "horizontal",
    cornerRadius: "8px",
    borderWidth: "1px",
    borderColor: strong ? ACCENT : LINE_COLOR,
    backgroundColor: strong ? ACCENT_SOFT : "#FFFFFF",
    paddingAll: "12px",
    contents: [
      { type: "text", text: label, size: "sm", weight: "bold", color: strong ? ACCENT : INK, flex: 1, wrap: true },
      { type: "text", text: "›", size: "md", color: strong ? ACCENT : MUTED, flex: 0, align: "end" },
    ],
    action: {
      type: "postback",
      // LINE caps an action label at 40 characters.
      label: label.slice(0, 40),
      data: await postbackData(SELECT_STAFF_ACTION, encodeStaffValue(data.serviceId, staffId)),
      displayText,
    },
  });

  const rows = await Promise.all([
    ...data.staff.map((s) => item(s.name, s.id, tx.askStaff(data.service, s.name), true)),
    item(tx.anyone, ANY_STAFF, tx.askAnyone(data.service), false),
  ]);

  return {
    altText: `${tx.pickStaff}: ${data.service}`.slice(0, 400) || message.slice(0, 400),
    contents: {
      type: "bubble",
      size: "kilo",
      header: header(data.service, tx.pickStaff, ACCENT),
      body: { type: "box", layout: "vertical", paddingAll: "16px", spacing: "sm", contents: rows },
    },
  };
}
