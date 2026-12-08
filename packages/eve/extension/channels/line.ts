/**
 * LINE Official Account, as an eve channel of its own (`defineChannel`), the same way as the
 * quotation example and eve's Telegram channel. What a chat needs between webhook calls (LINE's
 * reply token, who to push to, and a card waiting for the agent's reply) lives in the eve
 * session's channel state, which eve saves with the session. Redelivered webhooks are dropped by
 * eve through `idempotencyKey`. No Redis or other store is needed, and every serverless instance
 * sees the same state.
 *
 * `@mintelligence/chat-adapter-line` supplies the LINE parts: the signature check, Markdown to
 * Flex, the postback encoding and the API client.
 *
 * Webhook URL to set in LINE Developers Console: https://<domain or tunnel>/eve/v1/line
 * Needs LINE_CHANNEL_SECRET and LINE_CHANNEL_ACCESS_TOKEN; without them the route answers 503 and
 * the rest of the agent still runs.
 */
import {
  decodePostbackData,
  isInvalidReplyToken,
  lineFlex,
  lineText,
  markdownToFlex,
  markdownToLineText,
  requestLineApi,
  shouldRenderFlex,
  splitText,
  verifySignature,
  type LineFlexContainer,
  type LineOutboundMessage,
} from "@mintelligence/chat-adapter-line";
import { parseMarkdown } from "chat";
import { defineChannel, POST } from "eve/channels";
import type { SessionAuthContext } from "eve/context";
import { call } from "eve/events";
import { SessionNotActiveError } from "eve/sessions";
import { toolResultFrom } from "eve/tools";

import {
  CHANGE_BOOKING_ACTION,
  CONFIRM_BOOKING_ACTION,
  buildBookedFlex,
  buildReviewFlex,
} from "../lib/booking-flex";
import type { BookingDetails } from "../lib/core";
import { ANY_STAFF, findService, findStaff, getConfig } from "../lib/core";
import { formatDate, t } from "../lib/i18n";
import {
  SELECT_SLOT_ACTION,
  buildSlotPickerFlex,
  decodeSlotValue,
  hasSelectableSlots,
  type SlotPickerData,
} from "../lib/slot-flex";
import {
  SELECT_STAFF_ACTION,
  buildStaffPickerFlex,
  decodeStaffValue,
  type StaffPickerData,
} from "../lib/staff-flex";
import bookAppointment from "../tools/book_appointment";
import getAvailableSlots from "../tools/get_available_slots";
import listStaff from "../tools/list_staff";
import reviewBooking from "../tools/review_booking";

/** The webhook path. Extension mounts prefix channel ids, not route paths, so it stays this. */
export const LINE_WEBHOOK_PATH = "/eve/v1/line";

type PendingCard =
  | { kind: "staff"; data: StaffPickerData }
  | { kind: "slots"; data: SlotPickerData }
  | { kind: "review"; data: BookingDetails }
  | { kind: "booked"; data: BookingDetails };

/** What a chat keeps between webhook calls. Saved with the eve session. */
interface LineState {
  /** The customer's LINE user id: where pushes go when there is no reply token. */
  to: string | null;
  /** The latest webhook's reply token: free to use, once, for about a minute. */
  replyToken: string | null;
  replyTokenAt: number | null;
  /** The card for the last tool result that shows one; it goes out with the agent's reply. */
  pendingCard: PendingCard | null;
}

const INITIAL: LineState = { to: null, replyToken: null, replyTokenAt: null, pendingCard: null };

/** LINE says a reply token lasts about a minute; stop a little before. */
const REPLY_TOKEN_MS = 50_000;
/** At most five messages go in one reply or push. */
const PER_REQUEST = 5;
/** Typed by the customer to forget the chat. Never passed to the model. */
const CLEAR_COMMANDS = new Set(["เริ่มใหม่", "ล้างแชท", "/clear", "start over", "reset"]);

// ---------------------------------------------------------------------------------------------
// LINE's webhook, as much of it as this channel reads.

interface LineEvent {
  type: string;
  mode?: "active" | "standby";
  webhookEventId: string;
  timestamp: number;
  deliveryContext?: { isRedelivery: boolean };
  replyToken?: string;
  source: { type: "user" | "group" | "room"; userId?: string };
  message?: { type: string; text?: string };
  postback?: { data: string };
}

/**
 * Who a LINE user is to eve. Bookings are one-to-one chats, so the address is the user id and the
 * same customer always reaches the same session.
 */
const lineAuth = (userId: string): SessionAuthContext => ({
  authenticator: "line",
  principalType: "user",
  principalId: userId,
  attributes: {},
});

// ---------------------------------------------------------------------------------------------
// Sending.

const api = () => ({
  apiUrl: "https://api.line.me",
  channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN?.trim() ?? "",
});

/** The reply token, if it is still usable; it is spent as soon as it is taken. */
function takeReplyToken(state: LineState): string | null {
  const token = state.replyToken;
  const fresh = token && state.replyTokenAt !== null && Date.now() - state.replyTokenAt < REPLY_TOKEN_MS;
  state.replyToken = null;
  state.replyTokenAt = null;
  return fresh ? token : null;
}

/** Replies when the reply token allows (free), and pushes otherwise (counted against the quota). */
async function post(state: LineState, messages: LineOutboundMessage[]): Promise<void> {
  for (let i = 0; i < messages.length; i += PER_REQUEST) {
    const batch = messages.slice(i, i + PER_REQUEST);
    const replyToken = takeReplyToken(state);
    if (replyToken) {
      try {
        await requestLineApi(api(), "/v2/bot/message/reply", { body: { replyToken, messages: batch } });
        continue;
      } catch (error) {
        if (!isInvalidReplyToken(error)) throw error;
      }
    }
    if (!state.to) throw new Error("No LINE chat to send to.");
    await requestLineApi(api(), "/v2/bot/message/push", { body: { to: state.to, messages: batch } });
  }
}

/** The agent's Markdown as LINE shows it: plain text, or Flex when it has tables or headings. */
function render(markdown: string): LineOutboundMessage[] {
  const ast = parseMarkdown(markdown);
  if (shouldRenderFlex(ast, "auto")) {
    const flex = markdownToFlex(ast);
    if (flex.length > 0) return flex;
  }
  return splitText(markdownToLineText(markdown)).map((text) => lineText(text));
}

// ---------------------------------------------------------------------------------------------
// Cards for tool results.

/**
 * The card for a finished tool call, if it should show one. A mount prefixes the tool names
 * (`appointment__list_staff`), so the call is matched by the tool definition, not by its name.
 * Only a call that worked (`ok: true`) shows a card.
 */
function cardFromToolCall(observed: Parameters<typeof toolResultFrom>[0], output: unknown): PendingCard | null {
  const result = output as ({ ok?: boolean } & Record<string, unknown>) | undefined;
  if (!result?.ok) return null;
  if (toolResultFrom(observed, listStaff)) {
    // The staff picker only when the tool says the customer chooses.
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

/**
 * The agent's reply as text, then the card for the last tool result when there is one. Both go in
 * the same free reply (up to five messages), so the card stays short and holds only the booking.
 */
async function replyMessages(value: string, card: PendingCard | null): Promise<LineOutboundMessage[]> {
  const text = render(value);
  const flex = card ? await buildCard(value, card) : null;
  if (flex) {
    try {
      // lineFlex checks LINE's limits (alt text, bubble size, labels) before anything is sent.
      return [...text, lineFlex(flex.altText, flex.contents as LineFlexContainer)];
    } catch (err) {
      // A card LINE would refuse must not cost the customer the answer: send the text alone.
      console.error(`[line] ${card?.kind} card failed validation, sending text`, err);
    }
  }
  return text;
}

// ---------------------------------------------------------------------------------------------
// Card buttons: each becomes the message the customer would have typed.

/** Service and staff names for the text sent on the customer's behalf; ids when the Sheet fails. */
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

/** The staff id at the end of the text, for the agent to reuse (the customer sees the button's displayText). */
function staffTag(staffId: string): string {
  return staffId ? ` (staff: ${staffId})` : "";
}

/** The message a card button stands for, or null for a postback this channel did not make. */
async function textForPostback(data: string): Promise<string | null> {
  const { actionId, value } = await decodePostbackData(data, null);
  const tx = t();

  if (actionId === SELECT_STAFF_ACTION) {
    // From the list_staff card: the agent asks for a day and time next.
    const choice = decodeStaffValue(value);
    if (!choice) return null;
    const names = await displayNames(choice.serviceId, choice.staffId);
    const text = choice.staffId === ANY_STAFF ? tx.askAnyone(names.service) : tx.askStaff(names.service, names.staff);
    return `${text}${staffTag(choice.staffId)}`;
  }

  if (actionId === SELECT_SLOT_ACTION || actionId === CONFIRM_BOOKING_ACTION) {
    // A time from the slot card, or "confirm" on the summary card. The details go in the text, so
    // a button on an older card still says which booking it means.
    const slot = decodeSlotValue(value);
    if (!slot) return null;
    const names = await displayNames(slot.serviceId, slot.staffId);
    const say = actionId === CONFIRM_BOOKING_ACTION ? tx.confirmSlot : tx.askSlot;
    // The ISO date in brackets tells the model the exact day.
    const date = `${formatDate(slot.date)} (${slot.date})`;
    return `${say(names.service, names.staff ? tx.with(names.staff) : "", date, slot.time)}${staffTag(slot.staffId)}`;
  }

  if (actionId === CHANGE_BOOKING_ACTION) return tx.askChange;
  return null;
}

// ---------------------------------------------------------------------------------------------
// The channel.

export default defineChannel<LineState, { state: LineState }>({
  state: INITIAL,
  // Handlers read and change `ctx.channel.state`; eve saves the changes with the session.
  context: (state) => ({ state }),

  // Each webhook passes its reply token and the customer's id along with the message.
  deliver(payload, channel) {
    if (payload.state) Object.assign(channel.state, payload.state);
  },

  routes: [
    POST(LINE_WEBHOOK_PATH, async (request, { from }) => {
      const secret = process.env.LINE_CHANNEL_SECRET?.trim();
      if (!secret || !process.env.LINE_CHANNEL_ACCESS_TOKEN?.trim()) {
        return new Response("LINE is not configured.", { status: 503 });
      }
      const body = await request.text();
      if (!verifySignature(secret, body, request.headers.get("x-line-signature"))) {
        return new Response("Bad signature.", { status: 401 });
      }

      const { events = [] } = JSON.parse(body) as { events?: LineEvent[] };
      for (const event of events) {
        // Bookings are one-to-one chats; groups, rooms and standby events are left alone.
        const userId = event.source.userId;
        if (event.mode === "standby" || event.source.type !== "user" || !userId) continue;

        const source = from(userId);
        const state: Partial<LineState> = {
          to: userId,
          replyToken: event.replyToken ?? null,
          replyTokenAt: event.replyToken ? event.timestamp : null,
        };
        // eve drops a key it has seen, so a webhook LINE delivers again does not run twice.
        const options = { auth: lineAuth(userId), idempotencyKey: `line:${event.webhookEventId}`, state };

        let text: string | null = null;
        if (event.type === "message" && event.message?.type === "text" && event.message.text) {
          text = event.message.text;
        } else if (event.type === "postback" && event.postback) {
          text = await textForPostback(event.postback.data);
        }
        if (!text) continue;

        if (CLEAR_COMMANDS.has(text.trim().toLowerCase())) {
          // A delayed copy of this command must not end a newer session.
          if (event.deliveryContext?.isRedelivery) continue;
          try {
            await source.end({ reason: "customer cleared the chat" });
          } catch (err) {
            // No session yet, or it already ended: the next message starts fresh either way.
            if (!(err instanceof SessionNotActiveError)) throw err;
          }
          await post({ ...INITIAL, ...state }, [lineText(t().cleared)]);
          continue;
        }

        await source.send(text, { ...options, title: "LINE" });
      }
      return new Response("ok");
    }),
  ],

  events: {
    // LINE's loading dots while the agent works.
    "turn.started"(_event, ctx) {
      const { state } = ctx.channel;
      if (!state.to) return;
      ctx.waitUntil(
        requestLineApi(api(), "/v2/bot/chat/loading/start", { body: { chatId: state.to, loadingSeconds: 20 } }).catch(
          (error) => console.warn("[line] loading animation failed", error),
        ),
      );
    },

    // Remember the card for the last tool result that shows one; the agent's reply carries it.
    // The tool name lives on the call's call.requested fact, which the session view already holds.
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

    // The agent's reply, as a card when a tool left one, otherwise as text.
    async "content.completed"(event, ctx) {
      const { kind, phase, value } = event.data;
      // Narration is text written before a tool call (e.g. "let me check the schedule"). Skip it to
      // keep the reply token for the final answer (sent free with the Reply API instead of Push).
      if (kind !== "text" || phase === "narration" || typeof value !== "string" || !value) return;
      const { state } = ctx.channel;
      const card = state.pendingCard;
      state.pendingCard = null;
      await post(state, await replyMessages(value, card));
    },

    // A card left over from a turn with no reply must not ride on the next turn's answer.
    async "turn.settled"(event, ctx) {
      const { state } = ctx.channel;
      state.pendingCard = null;
      // The model call failed (provider down, out of credit, timeout): the customer would otherwise get
      // no answer at all. Say so, so they know to try again.
      if (event.data.outcome === "failed") {
        console.warn("[line] turn failed, sending an apology", event.data.error?.code, event.data.error?.id);
        await post(state, [lineText(t().failed)]).catch((err) => console.error("[line] apology failed", err));
      }
    },

    // A session that fails ends its turn "cancelled" and carries the error here instead.
    async "session.ended"(event, ctx) {
      if (event.data.outcome !== "failed") return;
      console.warn("[line] session failed, sending an apology", event.data.error?.code, event.data.error?.id);
      await post(ctx.channel.state, [lineText(t().failed)]).catch((err) => console.error("[line] apology failed", err));
    },
  },
});
