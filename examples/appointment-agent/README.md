# appointment-agent · example eve agent that takes bookings on LINE

**English** · [ภาษาไทย](README.th.md) · [← Repository README](../../README.md)

This is the agent the repository's **Deploy with Vercel** button installs. It is a small eve agent that mounts [`@mintelligence/eve-appointment`](../../packages/eve) and adds three things of its own: a persona, the model, and the settings. All the booking work (the LINE channel, the four tools, the booking rules and the Flex cards) comes from the extension.

## What is in this folder

| File | What it does | Change it when |
|---|---|---|
| `appointment.config.ts` | Reads the extension's settings from environment variables: the Google service account, the calendar ID and the shop-data Sheet ID. Everything is optional, so the agent starts even with none of them. | You want settings from somewhere other than env |
| `agent/extensions/appointment.ts` | Mounts the extension with that config. The file name is the prefix, so the tools are `appointment__list_staff` and so on, and the channel is `appointment__line` at `/eve/v1/line`. | Rarely |
| `agent/agent.ts` | The model, through Vercel AI Gateway: `AI_MODEL`, or `anthropic/claude-sonnet-5` by default. Also sets `defaultTools: false`, so customers can't steer the model into shell, file or web tools. | You want another default model |
| `agent/instructions.md` | The persona and tone only: a polite Thai booking assistant that says it is an AI. The booking steps and rules come from the extension. | You want a different voice |
| `agent/schedules/demo-reset.ts` | For public demos: every night at 03:00 Bangkok time, deletes the bookings the agent made. Runs only with `DEMO_RESET_BOOKINGS=true`, and never touches events people added | – |
| `agent/channels/eve.ts` | eve's own HTTP session API, for the `eve` terminal UI and for your Vercel deployments. In production it rejects browser requests (`placeholderAuth()`). | You add a web chat with real auth |
| `.env.example` | Every environment variable, with where to find each one | – |
| `package.json` · `vercel.json` · `tsconfig.json` | npm workspace member. The `build` script builds `packages/core` first, then runs `eve build`. | – |
| `AGENTS.md` · `CLAUDE.md` | eve's notes for coding agents working in this folder | – |

What it does **not** need: a database, Redis or any storage of its own.
- Shop data lives in a Google Sheet (or the made-up clinic built into the package).
- Bookings live in Google Calendar.
- A chat's state (the LINE reply token, and a card waiting for the agent's reply) lives in the eve session.

## How one message flows

```
LINE app ──▶ POST /eve/v1/line            (appointment__line, from the extension)
               │ 1. check x-line-signature with LINE_CHANNEL_SECRET (401 if wrong, 503 if unset)
               │ 2. one-to-one text, or a card button turned back into text
               │ 3. send to the eve session for this LINE user
               │    · idempotencyKey = webhookEventId → a redelivered event is dropped
               │    · the reply token goes into the session's channel state
               ▼
eve session ── instructions every turn:
               │   agent/instructions.md   persona (this folder)
               │   1-booking.md            booking steps and rules (extension)
               │   2-business.ts           shop data from the Sheet, 1-minute cache (extension)
               │   3-current-time.ts       today's date and time in Bangkok (extension)
               ▼
model (AI Gateway) ── calls a tool ──▶ list_staff · get_available_slots · review_booking · book_appointment
               │                              │
               │                              ▼
               │                      @mintelligence/eve-appointment-core
               │                      free slots · holidays · checks · Google Calendar / Sheets
               ▼
the tool's result becomes a pending card ──▶ the model's reply ──▶ one Flex card (or text)
               │
               ▼
LINE Reply API (free, while the token is under ~50 s old) · otherwise Push API (counts against the quota)
```

A booking takes about four messages:

1. **Customer:** "Any botox slots tomorrow afternoon?"
   The model calls `get_available_slots`, and the customer gets a **pick-a-time card**. If the shop lets customers choose staff, `list_staff` first shows a **pick-a-person card**.
2. **Customer taps a time.** The channel turns the tap into a message ("ขอจอง… เวลา 14:00 น.").
   The model asks for a nickname and a phone number.
3. **Customer answers.**
   The model calls `review_booking`. Nothing is written yet. The customer gets a **summary card** with Confirm / Change.
4. **Customer taps Confirm.**
   The model calls `book_appointment`, which checks the time again and creates the Calendar event. The customer gets a **booked card**.

Typing "เริ่มใหม่" ends the chat's session, and the next message starts fresh.

## Run it locally

From the repository root:

```bash
npm install
cp examples/appointment-agent/.env.example examples/appointment-agent/.env.local
npm run dev                                     # eve dev + terminal UI at http://127.0.0.1:2000
```

- **With no values at all** you can chat in the terminal UI with the made-up clinic. Run `npx eve link` once, or set `AI_GATEWAY_API_KEY`, for the model. The agent says it can't check the schedule until the Google values are set.
- **To talk through LINE**, add `LINE_CHANNEL_SECRET` and `LINE_CHANNEL_ACCESS_TOKEN`. Then run `cloudflared tunnel --url http://localhost:2000` and set the Webhook URL to `https://<tunnel>/eve/v1/line` ([LINE setup](../../docs/line.md)).
- **To book into a real calendar**, add the Google values ([Google Calendar setup](../../docs/google-calendar.md)).

## Deploy to Vercel

Use the **Deploy with Vercel** button in the [repository README](../../README.md#deploy-the-example-agent). It sets the Root Directory to `examples/appointment-agent` and asks for every value below. For the CLI route, see [docs/deploy.md](../../docs/deploy.md).

### Environment variables

| Variable | Needed | What happens without it |
|---|---|---|
| `LINE_CHANNEL_SECRET`, `LINE_CHANNEL_ACCESS_TOKEN` | for LINE | The agent runs, but `/eve/v1/line` answers 503 |
| `AI_GATEWAY_API_KEY` | yes | On Vercel the OIDC token still works, with no spending limit of its own. Locally, run `npx eve link` |
| `GOOGLE_CLIENT_EMAIL`, `GOOGLE_PRIVATE_KEY` | for booking | The agent tells customers it can't check the schedule yet |
| `GOOGLE_CALENDAR_ID` | for booking | Same as above |
| `CONFIG_SHEET_ID` | no | Empty or `demo` uses the made-up clinic, "คลินิกทำหน้า" |
| `AI_MODEL` | no | `anthropic/claude-sonnet-5` |
| `APPOINTMENT_LANGUAGE` | no | `th`. With `en`, the cards, buttons and answers are English (pair it with `CONFIG_SHEET_ID=demo-en` or an English Sheet) |
| `DEMO_RESET_BOOKINGS` | no | With `true`, the agent's bookings are deleted every night at 03:00, for public demos (`agent/schedules/demo-reset.ts`) |
| `GOOGLE_SERVICE_ACCOUNT_KEY` | no | An older form: the whole JSON key on one line, in place of the two Google values above |

Where to find each value: [docs/configuration.md](../../docs/configuration.md). Redeploy after changing any of them.

## Make it your own

- **Another shop:** copy the [Sheet template](../../templates/business-config-template.xlsx), fill it in, share it with the service account, and set `CONFIG_SHEET_ID`. No code change and no redeploy after the first one. See [Shop data](../../docs/google-sheet.md).
- **Another voice:** edit `agent/instructions.md`. Keep the booking rules out of it, because they come from the extension and apply to every shop.
- **In English:** set `APPOINTMENT_LANGUAGE=en` and use `CONFIG_SHEET_ID=demo-en` (the made-up clinic in English) or a Sheet filled in English.
- **Another model:** set `AI_MODEL` to any `provider/model` id on AI Gateway, e.g. `anthropic/claude-haiku-5.5`.
- **In an agent you already have:** skip this folder. `npm install @mintelligence/eve-appointment` and copy `agent/extensions/appointment.ts`, as in the [Quick start](../../README.md#quick-start-add-it-to-your-agent).

## What was tested

- **The automated tests:**
  - unit tests for the free-slot maths in `packages/core`, run by `npm test`;
  - in CI, a build of this agent with no environment values.
- **For 0.2.0, an end-to-end run:** signed LINE webhooks against the built agent, with a scripted model and with the LINE and Google APIs answered locally.
  - A time card, a summary card and a booked card each went out with the Reply API, and the Calendar event was created.
  - A redelivered event was dropped, "เริ่มใหม่" worked, group messages were ignored, and nothing was pushed.
- **Not tested yet:** a live LINE Official Account with a real model and a real calendar.

## Known gaps

- **Made-up data only.** Messages pass through the model provider (PDPA).
- **The agent cannot cancel or move a booking.** The shop does that in the person's own calendar.
- **One booking per calendar per start time.** Any event not marked Free blocks that time.
