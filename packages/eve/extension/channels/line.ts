import { createMemoryState } from "@chat-adapter/state-memory";
import {
  createLineAdapter,
  lineFlex,
  linePostable,
  type LineFlexContainer,
} from "@mintelligence/chat-adapter-line";
import { chatSdkChannel } from "eve/channels/chat-sdk";
import { call } from "eve/events";
import { toolResultFrom } from "eve/tools";
import { sessions } from "eve/server";
import { SessionNotActiveError } from "eve/sessions";

import type { BookingDetails } from "../lib/core";
import {
  CHANGE_BOOKING_ACTION,
  CONFIRM_BOOKING_ACTION,
  buildBookedFlex,
  buildReviewFlex,
} from "../lib/booking-flex";
import { ANY_STAFF, findService, findStaff, getConfig } from "../lib/core";
import {
  SELECT_SLOT_ACTION,
  buildSlotPickerFlex,
  decodeSlotValue,
  formatThaiDate,
  hasSelectableSlots,
  type SlotPickerData,
} from "../lib/slot-flex";
import { thaiWeekdayOf } from "../lib/core";
import {
  SELECT_STAFF_ACTION,
  buildStaffPickerFlex,
  decodeStaffValue,
  type StaffPickerData,
} from "../lib/staff-flex";
import extension from "../extension";
import bookAppointment from "../tools/book_appointment";
import getAvailableSlots from "../tools/get_available_slots";
import listStaff from "../tools/list_staff";
import reviewBooking from "../tools/review_booking";

// LINE channel through Vercel Chat SDK and M Intelligence's adapter, @mintelligence/chat-adapter-line
//
// credential อ่านจาก env (ใส่ใน .env.local) — ต้องมีทั้งสองค่า ไม่งั้น dev server จะเปิดไม่ขึ้น:
//   LINE_CHANNEL_SECRET        ใช้ตรวจลายเซ็น webhook (x-line-signature)
//   LINE_CHANNEL_ACCESS_TOKEN  ใช้ส่งข้อความกลับ
// (ลองทำให้ปิด channel อัตโนมัติเมื่อไม่มีค่าแล้ว แต่ eve compile channel แบบ static
//  จึงใช้ default export แบบมีเงื่อนไขไม่ได้ — ทั้ง disableRoute() และ channel เปล่า)
//
// Webhook URL ที่ต้องตั้งใน LINE Developers Console:
//   https://<โดเมน หรือ tunnel>/eve/v1/line
//
// The adapter verifies signatures, drops redelivered events that already ran, answers with the free
// Reply API while the event's reply token is valid (it keeps the token in state), then falls back to the
// metered Push API, and turns postbacks back into bot.onAction(actionId) with event.value.
type PendingCard =
  | { kind: "staff"; data: StaffPickerData }
  | { kind: "slots"; data: SlotPickerData }
  | { kind: "review"; data: BookingDetails }
  | { kind: "booked"; data: BookingDetails };

/**
 * The card for a finished tool call, if it should show one. A mount prefixes the tool names
 * (`appointment__list_staff`), so the call is matched by the tool definition, not by its name.
 * Only a call that worked (`ok: true`) shows a card.
 */
function cardFromToolCall(observed: Parameters<typeof toolResultFrom>[0], output: unknown): PendingCard | null {
  const result = output as ({ ok?: boolean } & Record<string, unknown>) | undefined;
  if (!result?.ok) return null;
  if (toolResultFrom(observed, listStaff)) {
    // แสดงปุ่มเลือกคนเฉพาะเมื่อ tool บอกว่าต้องให้ลูกค้าเลือก
    return result.chooseStaff ? { kind: "staff", data: result as unknown as StaffPickerData } : null;
  }
  if (toolResultFrom(observed, getAvailableSlots)) {
    return Array.isArray(result.days) ? { kind: "slots", data: result as unknown as SlotPickerData } : null;
  }
  if (toolResultFrom(observed, reviewBooking)) return { kind: "review", data: result as unknown as BookingDetails };
  if (toolResultFrom(observed, bookAppointment)) return { kind: "booked", data: result as unknown as BookingDetails };
  return null;
}

async function buildCard(message: string, card: PendingCard) {
  switch (card.kind) {
    case "staff":
      return buildStaffPickerFlex(message, card.data);
    case "slots":
      return hasSelectableSlots(card.data) ? buildSlotPickerFlex(message, card.data) : null;
    case "review":
      return buildReviewFlex(message, card.data);
    case "booked":
      return buildBookedFlex(message, card.data);
  }
}

// Not exported: their inferred types name Chat SDK internals, which `eve extension build` cannot emit.
const { bot, channel, send } = chatSdkChannel({
  userName: extension.config.botName,
  adapters: {
    line: createLineAdapter(),
  },
  // PoC: เก็บ state ใน memory (หายเมื่อ restart)
  // production ต้องเปลี่ยนเป็น durable state เช่น Redis/Upstash ตามที่ eve docs แนะนำ
  state: createMemoryState(),
  // LINE แก้ไขข้อความที่ส่งไปแล้วไม่ได้ จึงต้องปิด streaming แบบ post-then-edit
  // และส่งคำตอบทีเดียวตอนจบ
  streaming: false,
  events: {
    // จำผลของ tool ล่าสุดที่ต้องแสดงเป็นการ์ด ไว้ใน state ของแชทนี้ แล้วใช้ตอน agent ตอบ
    // eve has no default handler for call.settled, so this replaces nothing. The tool name lives on
    // the call's call.requested fact, which the session view already holds.
    "call.settled"(event, ctx) {
      const { callId, outcome, output, outputRef } = event.data;
      if (outcome !== "completed") return;
      const observed = call(ctx.view, callId);
      if (output === undefined && outputRef) {
        // eve stores large outputs by reference, not inline, so no card can be built from them.
        console.warn(`[line] ${observed?.name} output is too large to show as a card (${outputRef.size} bytes)`);
        return;
      }
      const card = cardFromToolCall(observed, output);
      if (card) ctx.channel.state.pendingCard = card;
    },

    // แทนที่ default: ส่งคำตอบเป็น Flex ถ้ามีการ์ดค้างไว้ ไม่งั้นส่งข้อความธรรมดา
    async "content.completed"(event, ctx) {
      const { kind, phase, value } = event.data;
      const ch = ctx.channel;
      // Narration is text written before a tool call (e.g. "let me check the schedule"). Skip it to keep
      // the reply token for the final answer (sent free with the Reply API instead of Push).
      if (kind !== "text" || phase === "narration" || typeof value !== "string" || !value || !ch.thread) return;

      const card = ch.state.pendingCard as PendingCard | null | undefined;
      ch.state.pendingCard = null;
      const flex = card ? await buildCard(value, card) : null;
      if (flex) {
        let message;
        try {
          // lineFlex checks LINE's limits (alt text, bubble size, labels) before anything is sent.
          message = lineFlex(flex.altText, flex.contents as LineFlexContainer);
        } catch (err) {
          // A card LINE would refuse must not cost the customer the answer: send it as text instead.
          console.error(`[line] ${card?.kind} card failed validation, sending text`, err);
        }
        if (message) {
          await ch.thread.post(linePostable(message, { fallbackText: value }));
          return;
        }
      }
      await ch.thread.post({ markdown: value });
    },
  },
});

// คำสั่งล้างประวัติแชท: พิมพ์ใน LINE แล้ว agent จะลืมบทสนทนาก่อนหน้า
// ข้อความนี้ไม่ถูกส่งให้โมเดล จึงไม่เสียค่าโมเดลและ agent ไม่ตอบเอง
const CLEAR_COMMANDS = new Set(["เริ่มใหม่", "ล้างแชท", "/clear"]);

// session ล่าสุดของแต่ละแชท (thread.id → session id ของ eve) ได้มาจาก send()
// เพราะ chatSdkChannel ไม่มีคำสั่งล้าง session ให้โดยตรง
// เก็บใน memory: ถ้า restart dev server แล้วพิมพ์คำสั่งล้างก่อนข้อความอื่น จะยังไม่รู้จัก session
const sessionIds = new Map<string, string>();

/** Hands a message to eve and remembers the session that holds this chat. */
async function sendToAgent(text: string, thread: Parameters<typeof send>[1]["thread"], threadId: string) {
  const delivery = await send(text, { thread });
  sessionIds.set(threadId, delivery.sessionId);
}

// แชท 1:1 กับ LINE OA: handler นี้ทำงานกับทุกข้อความใน DM
// ก่อน onSubscribedMessage/onNewMention จึงไม่ต้อง subscribe thread
// ข้อความจาก userId เดิมจะวนกลับเข้า eve session เดิม (thread = continuation address)
bot.onDirectMessage(async (thread, message) => {
  if (CLEAR_COMMANDS.has(message.text.trim())) {
    const sessionId = sessionIds.get(thread.id);
    if (!sessionId) {
      await thread.post("ยังล้างประวัติไม่ได้ค่ะ ลองพิมพ์ข้อความอื่นก่อน 1 ครั้ง แล้วพิมพ์ \"เริ่มใหม่\" อีกครั้งนะคะ");
      return;
    }
    // eve 1.x has no clear on a Chat SDK thread. Ending the session releases the thread, so the
    // next message starts a fresh session with no history.
    try {
      await sessions.end(sessionId, { reason: "customer cleared the chat" });
      console.info("[line] ended session", sessionId);
    } catch (err) {
      // Already ended (e.g. idle timeout): the next message starts a fresh session anyway.
      if (!(err instanceof SessionNotActiveError)) throw err;
    }
    sessionIds.delete(thread.id);
    await thread.post("ล้างประวัติการสนทนาแล้วค่ะ เริ่มคุยใหม่ได้เลยนะคะ");
    return;
  }

  await sendToAgent(message.text, thread, thread.id);
});

/**
 * ชื่อบริการและผู้ให้บริการสำหรับข้อความที่ส่งเข้า agent แทนลูกค้า
 * (ถ้าโหลด config ไม่ได้ ใช้ id แทน agent ยังเข้าใจได้)
 */
async function displayNames(serviceId: string, staffId: string): Promise<{ service: string; staff: string }> {
  try {
    const config = await getConfig();
    return {
      service: findService(config, serviceId)?.name ?? serviceId,
      staff: staffId && staffId !== ANY_STAFF ? (findStaff(config, staffId)?.name ?? staffId) : "",
    };
  } catch {
    return { service: serviceId, staff: staffId === ANY_STAFF ? "" : staffId };
  }
}

/** ส่วนท้ายข้อความ: บอก id ของผู้ให้บริการให้ agent ใช้ต่อ (ลูกค้าเห็นแค่ displayText ของปุ่ม) */
function staffTag(staffId: string): string {
  return staffId ? ` (staff: ${staffId})` : "";
}

// ลูกค้ากดปุ่มเลือกผู้ให้บริการในการ์ดจาก list_staff: ส่งตัวเลือกเข้า agent แล้ว agent จะถามวันเวลาต่อ
bot.onAction(SELECT_STAFF_ACTION, async (event) => {
  const choice = decodeStaffValue(event.value);
  if (!event.thread || !choice) return;
  const names = await displayNames(choice.serviceId, choice.staffId);
  const who = choice.staffId === ANY_STAFF ? " ใครก็ได้ที่ว่าง" : `กับ${names.staff}`;
  const text = `ขอ${names.service}${who}${staffTag(choice.staffId)}`;
  const thread = event.thread as Parameters<typeof send>[1]["thread"];
  await sendToAgent(text, thread, event.thread.id);
});

// ลูกค้ากดปุ่มเวลาใน Flex: ส่งเวลาที่เลือกเข้า agent เหมือนลูกค้าพิมพ์บอกเอง
// agent จะขอชื่อเล่น/เบอร์ และให้ยืนยันก่อนจองตาม instructions
bot.onAction(SELECT_SLOT_ACTION, async (event) => {
  const slot = decodeSlotValue(event.value);
  if (!event.thread || !slot) return;
  const names = await displayNames(slot.serviceId, slot.staffId);
  const text =
    `ขอจอง${names.service}${names.staff ? ` กับ${names.staff}` : ""} ` +
    `${formatThaiDate(slot.date, thaiWeekdayOf(slot.date))} (${slot.date}) เวลา ${slot.time} น.${staffTag(slot.staffId)}`;
  // ActionEvent.thread มี type กว้างกว่าที่ send() รับ แต่เป็น thread ของ adapter เดียวกัน
  const thread = event.thread as Parameters<typeof send>[1]["thread"];
  await sendToAgent(text, thread, event.thread.id);
});

// ลูกค้ากด "ยืนยันการจอง" บนการ์ดสรุป: ส่งคำยืนยันพร้อมรายละเอียดเข้า agent
// ใส่บริการ/ผู้ให้บริการ/วัน/เวลาในข้อความด้วย ถ้าลูกค้ากดปุ่มของการ์ดเก่า agent จะรู้ว่ายืนยันรายการไหน
bot.onAction(CONFIRM_BOOKING_ACTION, async (event) => {
  const slot = decodeSlotValue(event.value);
  if (!event.thread || !slot) return;
  const names = await displayNames(slot.serviceId, slot.staffId);
  const text =
    `ยืนยันการจอง${names.service}${names.staff ? ` กับ${names.staff}` : ""} ` +
    `${formatThaiDate(slot.date, thaiWeekdayOf(slot.date))} (${slot.date}) เวลา ${slot.time} น.${staffTag(slot.staffId)}`;
  const thread = event.thread as Parameters<typeof send>[1]["thread"];
  await sendToAgent(text, thread, event.thread.id);
});

bot.onAction(CHANGE_BOOKING_ACTION, async (event) => {
  if (!event.thread) return;
  const thread = event.thread as Parameters<typeof send>[1]["thread"];
  await sendToAgent("ขอเปลี่ยนวันเวลานัดค่ะ", thread, event.thread.id);
});

export default channel;
