// สร้าง LINE Flex message สำหรับให้ลูกค้ากดเลือกเวลานัด
// ใช้ผลลัพธ์จาก tool get_available_slots โดยตรง (ไม่ให้โมเดลสร้าง JSON เอง)
// ปุ่มเวลาแต่ละปุ่มเป็น postback: กดแล้ว LINE ส่ง webhook กลับมา → line.ts → bot.onAction

import { formatDate, t } from "./i18n";
import { ACCENT, ACCENT_SOFT, MUTED, header } from "./theme";
import { postbackData } from "./postback";

export const SELECT_SLOT_ACTION = "select_slot";

const MAX_DAYS = 4;
const MAX_TIMES_PER_DAY = 20;
const BUTTONS_PER_ROW = 4;
/** Stay under LINE's 50 KB carousel limit with room to spare. */
const CAROUSEL_BYTES = 45_000;

const THAI_MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];

/** ผลลัพธ์ของ get_available_slots ส่วนที่ใช้สร้างการ์ด */
export interface SlotPickerData {
  serviceId: string;
  /** ชื่อบริการ */
  service: string;
  /** id ผู้ให้บริการที่ลูกค้าขอ / "any" / "" (ร้านไม่แยกผู้ให้บริการ) */
  staffId: string;
  /** ชื่อผู้ให้บริการ (ว่างถ้าเป็นใครก็ได้หรือร้านไม่แยกคน) */
  staffName: string;
  durationMinutes: number;
  days: { date: string; weekday: string; times: string[] }[];
}

/** Thai date label; kept for code that imports it. The cards use `formatDate`, which follows `language`. */
export function formatThaiDate(date: string, weekday: string): string {
  const [, m, d] = date.split("-").map(Number);
  return `${weekday} ${d} ${THAI_MONTHS[m - 1]}`;
}

const ID = /^[a-z0-9_-]{1,40}$/;

/**
 * ค่าที่ฝังใน postback ของปุ่ม: "serviceId|staffId|YYYY-MM-DD|HH:mm"
 * ร้านที่ไม่แยกผู้ให้บริการ (staffId ว่าง) ใช้แบบเดิม "serviceId|YYYY-MM-DD|HH:mm"
 */
export function encodeSlotValue(serviceId: string, staffId: string, date: string, time: string): string {
  return staffId ? `${serviceId}|${staffId}|${date}|${time}` : `${serviceId}|${date}|${time}`;
}

/** อ่านได้ทั้งแบบ 3 ส่วน (การ์ดเก่าที่ค้างในแชท) และ 4 ส่วน */
export function decodeSlotValue(
  value: string | undefined,
): { serviceId: string; staffId: string; date: string; time: string } | null {
  const parts = (value ?? "").split("|");
  const [serviceId, staffId, date, time] = parts.length === 3 ? [parts[0], "", parts[1], parts[2]] : parts;
  if (
    parts.length < 3 ||
    parts.length > 4 ||
    !ID.test(serviceId ?? "") ||
    (staffId !== "" && !ID.test(staffId ?? "")) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date ?? "") ||
    !/^\d{2}:\d{2}$/.test(time ?? "")
  ) {
    return null;
  }
  return { serviceId, staffId, date, time };
}

/** มีเวลาว่างให้แสดงไหม (ถ้าไม่มี ส่งเป็นข้อความธรรมดา) */
export function hasSelectableSlots(data: SlotPickerData): boolean {
  return data.days.some((d) => d.times.length > 0);
}

/** Morning (before 12:00), afternoon (12:00–16:59) and evening (17:00 on), for grouping the times. */
function partOfDay(time: string): "morning" | "afternoon" | "evening" {
  const hour = Number(time.slice(0, 2));
  return hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
}

/**
 * A carousel with one card per day: the day as a coloured header, then the free times as chips,
 * grouped into morning, afternoon and evening. Tapping a chip sends the time to the agent.
 * The agent's own words go out as a text message before the carousel.
 */
export async function buildSlotPickerFlex(message: string, data: SlotPickerData) {
  const tx = t();
  const days = data.days.filter((d) => d.times.length > 0).slice(0, MAX_DAYS);
  const caption = [data.service, tx.minutes(data.durationMinutes), data.staffName].filter(Boolean).join(" · ");

  const chip = async (day: string, dateLabel: string, time: string) => ({
    type: "box",
    layout: "vertical",
    flex: 1,
    cornerRadius: "8px",
    borderWidth: "1px",
    borderColor: ACCENT,
    backgroundColor: ACCENT_SOFT,
    paddingTop: "8px",
    paddingBottom: "8px",
    contents: [{ type: "text", text: time, align: "center", size: "sm", weight: "bold", color: ACCENT }],
    action: {
      type: "postback",
      label: time,
      data: await postbackData(SELECT_SLOT_ACTION, encodeSlotValue(data.serviceId, data.staffId, day, time)),
      displayText: tx.askSlot(data.service, data.staffName ? tx.with(data.staffName) : "", dateLabel, time),
    },
  });

  const bubbles = await Promise.all(
    days.map(async (day) => {
      const dateLabel = formatDate(day.date);
      const times = day.times.slice(0, MAX_TIMES_PER_DAY);
      const groups: { label: string; times: string[] }[] = [];
      for (const time of times) {
        const label = tx.partOfDay[partOfDay(time)];
        const last = groups.at(-1);
        if (last?.label === label) last.times.push(time);
        else groups.push({ label, times: [time] });
      }
      const sections = await Promise.all(
        groups.map(async (group) => {
          const rows = [];
          for (let i = 0; i < group.times.length; i += BUTTONS_PER_ROW) {
            const rowTimes = group.times.slice(i, i + BUTTONS_PER_ROW);
            rows.push({
              type: "box",
              layout: "horizontal",
              spacing: "sm",
              contents: [
                ...(await Promise.all(rowTimes.map((time) => chip(day.date, dateLabel, time)))),
                // Keep the last row's chips as wide as the others.
                ...Array.from({ length: BUTTONS_PER_ROW - rowTimes.length }, () => ({ type: "filler" })),
              ],
            });
          }
          return {
            type: "box",
            layout: "vertical",
            spacing: "sm",
            contents: [{ type: "text", text: group.label, size: "xs", weight: "bold", color: MUTED }, ...rows],
          };
        }),
      );
      const more = day.times.length - times.length;
      return {
        type: "bubble",
        size: "kilo",
        header: header(caption, dateLabel, ACCENT),
        body: {
          type: "box",
          layout: "vertical",
          paddingAll: "16px",
          spacing: "lg",
          contents: [
            ...sections,
            ...(more > 0 ? [{ type: "text", text: tx.moreTimes, size: "xxs", color: MUTED, wrap: true }] : []),
          ],
        },
      };
    }),
  );

  // LINE refuses a carousel over 50 KB. Long service names and Thai text make the cards bigger, so
  // drop days from the end until it fits with room to spare.
  while (bubbles.length > 1 && Buffer.byteLength(JSON.stringify({ type: "carousel", contents: bubbles })) > CAROUSEL_BYTES) {
    bubbles.pop();
  }

  const first = days[0] ? formatDate(days[0].date) : "";
  return {
    altText: `${tx.pickTime}: ${data.service} ${first}`.trim().slice(0, 400) || message.slice(0, 400),
    contents: bubbles.length === 1 ? bubbles[0] : { type: "carousel", contents: bubbles },
  };
}
