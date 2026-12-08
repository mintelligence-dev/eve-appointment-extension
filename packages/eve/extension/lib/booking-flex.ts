// The booking summary cards:
//   - review: before booking (from review_booking), with Confirm / Change
//   - booked: after booking (from book_appointment), with "Add to Google Calendar"
// The agent's own words go out as a text message before the card, so the card only holds the booking.

import { postbackData } from "./postback";

import type { BookingDetails } from "./core";
import { formatDate, t } from "./i18n";
import { encodeSlotValue } from "./slot-flex";
import { ACCENT, LINE_COLOR, MUTED, SUCCESS, header, row, whenBlock } from "./theme";

export const CONFIRM_BOOKING_ACTION = "confirm_booking";
export const CHANGE_BOOKING_ACTION = "change_booking";

function detailRows(d: BookingDetails) {
  const tx = t();
  return [
    ...(d.staffName ? [row(tx.rowStaff, d.staffName)] : []),
    row(tx.rowNickname, d.nickname),
    row(tx.rowPhone, d.phoneMasked),
  ];
}

function body(d: BookingDetails, color: string, extra: unknown[] = []) {
  const tx = t();
  return {
    type: "box",
    layout: "vertical",
    paddingAll: "16px",
    spacing: "md",
    contents: [
      whenBlock(formatDate(d.date), tx.timeRange(d.time, d.endTime), color),
      { type: "box", layout: "vertical", spacing: "sm", contents: detailRows(d) },
      ...extra,
    ],
  };
}

/** A Google Calendar "add event" link for the booking, in Bangkok time. */
function addToCalendarUrl(d: BookingDetails): string {
  const stamp = (date: string, time: string) => `${date.replaceAll("-", "")}T${time.replace(":", "")}00`;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `${d.service} – ${d.businessName}`,
    dates: `${stamp(d.date, d.time)}/${stamp(d.date, d.endTime)}`,
    ctz: "Asia/Bangkok",
    details: d.staffName ? `${d.service} (${d.staffName})` : d.service,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

/** The summary before booking, with Confirm and Change. */
export async function buildReviewFlex(message: string, d: BookingDetails) {
  const tx = t();
  const slot = encodeSlotValue(d.serviceId, d.staffId, d.date, d.time);
  const [confirmData, changeData] = await Promise.all([
    postbackData(CONFIRM_BOOKING_ACTION, slot),
    postbackData(CHANGE_BOOKING_ACTION, slot),
  ]);
  return {
    altText: `${tx.reviewTitle}: ${d.service} ${formatDate(d.date)} ${tx.time(d.time)}`.slice(0, 400) || message.slice(0, 400),
    contents: {
      type: "bubble",
      size: "mega",
      header: header(tx.reviewTitle, d.service, ACCENT, tx.minutes(d.durationMinutes)),
      body: body(d, ACCENT),
      footer: {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        paddingAll: "16px",
        paddingTop: "0px",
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
            style: "link",
            height: "sm",
            color: MUTED,
            action: { type: "postback", label: tx.change, data: changeData, displayText: tx.askChange },
          },
        ],
      },
    },
  };
}

/** The confirmation after booking. */
export function buildBookedFlex(message: string, d: BookingDetails) {
  const tx = t();
  const note = [
    { type: "separator", color: LINE_COLOR },
    { type: "text", text: tx.rescheduleNote(d.businessName, d.contact ?? ""), wrap: true, size: "xs", color: MUTED },
  ];
  return {
    altText: `${tx.bookedTitle} ${d.service} ${formatDate(d.date)} ${tx.time(d.time)}`.slice(0, 400) || message.slice(0, 400),
    contents: {
      type: "bubble",
      size: "mega",
      header: header(d.businessName, tx.bookedTitle, SUCCESS, `${d.service} · ${tx.minutes(d.durationMinutes)}`),
      body: body(d, SUCCESS, note),
      footer: {
        type: "box",
        layout: "vertical",
        paddingAll: "16px",
        paddingTop: "0px",
        contents: [
          {
            type: "button",
            style: "secondary",
            action: { type: "uri", label: tx.addToCalendar, uri: addToCalendarUrl(d) },
          },
        ],
      },
    },
  };
}
