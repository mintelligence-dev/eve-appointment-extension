# eve Appointment Extension

Take bookings on a LINE Official Account for appointment-based businesses (clinics, barbers, spas…). Customers pick a service, a person and a time from Flex cards, and the booking goes into Google Calendar. Each shop is set up from a Google Sheet with no code changes. Built for [eve](https://eve.dev) agents, with a made-up clinic as the example.

[![CI](https://github.com/mintelligence-dev/eve-appointment-extension/actions/workflows/ci.yml/badge.svg)](https://github.com/mintelligence-dev/eve-appointment-extension/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![eve](https://img.shields.io/badge/eve-1.5-black)](https://eve.dev)
[![LINE](https://img.shields.io/badge/LINE-Messaging%20API-06C755?logo=line&logoColor=white)](https://developers.line.biz/en/docs/messaging-api/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![eve on npm](https://img.shields.io/npm/v/@mintelligence/eve-appointment?label=eve)](https://www.npmjs.com/package/@mintelligence/eve-appointment)
[![core on npm](https://img.shields.io/npm/v/@mintelligence/eve-appointment-core?label=core)](https://www.npmjs.com/package/@mintelligence/eve-appointment-core)

**English** · [ภาษาไทย](README.th.md)

> **This is a PoC. Use made-up data only, never real customer data:** messages pass through the model provider (PDPA).

Deploy your own copy of the example agent. The button asks for your LINE channel, a Google service account and calendar, and an AI Gateway key ([step by step](#deploy-the-example-agent)):

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fmintelligence-dev%2Feve-appointment-extension&root-directory=examples%2Fappointment-agent&project-name=clinic-appointment&repository-name=clinic-appointment&env=LINE_CHANNEL_SECRET,LINE_CHANNEL_ACCESS_TOKEN,GOOGLE_CLIENT_EMAIL,GOOGLE_PRIVATE_KEY,GOOGLE_CALENDAR_ID,CONFIG_SHEET_ID,AI_GATEWAY_API_KEY&envDefaults=%7B%22CONFIG_SHEET_ID%22%3A%22demo%22%7D&envDescription=LINE%20Messaging%20API%20credentials%2C%20Google%20service%20account%2C%20Google%20Calendar%20ID%2C%20shop-data%20Google%20Sheet%20ID%20%28or%20demo%29%2C%20and%20an%20AI%20Gateway%20key%20with%20a%20spending%20limit.&envLink=https%3A%2F%2Fgithub.com%2Fmintelligence-dev%2Feve-appointment-extension%2Fblob%2Fmain%2Fdocs%2Fconfiguration.md)

> The packages were renamed: `@eve-appointment-extension/eve` is now `@mintelligence/eve-appointment`, and `@eve-appointment-extension/core` is now `@mintelligence/eve-appointment-core`. See the [changelog](CHANGELOG.md).

## Try it on LINE

<img src="docs/assets/demo-line-qr.png" alt="QR code to add the Glow Skin Clinic demo on LINE" width="160" align="right">

**Live demo: [Glow Skin Clinic](https://line.me/R/ti/p/@788bmypl)** (LINE `@788bmypl`). Scan the QR code with the LINE app or open the link on your phone, then ask *"Can I book Botox tomorrow afternoon?"*. Pick a time on the card, give a made-up name and a phone number in Thai format (e.g. `081 234 5678`), and confirm.

- It is the example agent in English (`APPOINTMENT_LANGUAGE=en`, `CONFIG_SHEET_ID=demo-en`), a made-up clinic with a real Google Calendar behind it.
- **Use made-up data only.** Bookings are deleted every night at 03:00 Bangkok time (`DEMO_RESET_BOOKINGS=true`).
- Type `start over` to begin again.

<br clear="right">

## What is in this repository

| | What it is | How to use it |
|---|---|---|
| [`packages/eve`](packages/eve) | The eve extension: a LINE channel, the four booking tools, the booking instructions and the Flex cards (pick a person, pick a time, booking summary) | `npm install @mintelligence/eve-appointment`, then mount it ([Quick start](#quick-start-add-it-to-your-agent)) |
| [`packages/core`](packages/core) | The booking rules on their own, with no LINE or eve dependency: free-slot maths, Thai public holidays, shop data from a Google Sheet, staff calendars and booking checks | `npm install @mintelligence/eve-appointment-core` |
| [`examples/appointment-agent`](examples/appointment-agent) | A ready-made booking agent built on the extension: persona, model choice and settings from environment variables. [What each file does and how a message flows](examples/appointment-agent/README.md) | [Deploy your own copy](#deploy-the-example-agent) |
| [`templates/`](templates) | The shop-data Sheet template | [Set up shop data](#set-up-shop-data-google-sheet) |
| [`docs/`](docs) | Step-by-step guides, in English (`*.md`) and Thai (`*.th.md`) | Linked from each section below |

## How it works

```
customer ── LINE ──▶ /eve/v1/line ── eve channel: signature check · redelivered events dropped · state in the session
                          │
                          ├─ card buttons (pick a person / a time / confirm) ──▶ passed to the agent as the customer's answer
                          │
                          └─ eve agent ── list_staff · get_available_slots · review_booking · book_appointment
                                  │                                   │
                                  │ shop data every turn              │ free/busy · create event
                                  ▼                                   ▼
                          Google Sheet (1-minute cache)        Google Calendar (shop / per person)
                                                                      │
customer ◀── answer + Flex card (reply) ◀─────────────────────────────┘
```

1. **Takes bookings in LINE.** The agent asks for the service, then shows a card to pick a doctor/staff member (when the shop splits them) and a card of free times. Customers tap instead of typing.
2. **Confirms before booking.** `review_booking` checks everything and shows a summary card with **Confirm** / **Change**. Only the confirm button leads to `book_appointment`, which checks the time again before writing.
3. **Books into Google Calendar.** Free slots come from real events. Each person can have their own calendar, with a copy of every booking in the shop's combined calendar.
4. **Sets up each shop from a Google Sheet:** name, services and their length, opening hours, closed days, staff and shop rules. Edits apply within 1 minute, with no redeploy. Without a Sheet it uses a made-up clinic.
5. **Closes on Thai public holidays automatically**, with per-day closed/open overrides in the `closures` tab.
6. **Any model on Vercel AI Gateway:** one `AI_GATEWAY_API_KEY`, and `AI_MODEL` to switch models (default `anthropic/claude-sonnet-5`).

## Safeguards

| Rule | How it is enforced |
|---|---|
| Forged webhooks are rejected | The channel checks `x-line-signature` with `LINE_CHANNEL_SECRET`. Events LINE redelivers are dropped by eve, keyed on `webhookEventId` (`idempotencyKey`), and a redelivered "start over" is ignored. |
| The agent never invents free times or a booking | Free times come only from `get_available_slots`. If a tool answers `ok: false`, the agent says it cannot check the schedule and gives the shop's contact. It never says "booked" before `book_appointment` returns `ok: true` (rules in `packages/eve/extension/instructions/1-booking.md`). |
| Nothing is booked without the customer's confirmation | `review_booking` writes nothing. `book_appointment` runs after the customer confirms, and checks the time again, because someone else may have taken it in between. |
| One time slot never becomes two bookings | The event id is derived from the calendar and the start time, so Google refuses a second booking at the same time (409). The same customer retrying gets their existing booking back; anyone else gets "slot taken" and other times. |
| Only the data a booking needs | The agent asks for a nickname and a phone number only, never an ID card number or address. Tool results and cards show the phone number masked. |
| Customers cannot steer the model outside booking | eve's optional default tools (bash, files, web fetch and search) are off with `defaultTools: false`, so the model only has the four booking tools. |
| A broken Sheet never misleads customers | A wrong value keeps the last valid shop data and logs the row. If the Sheet cannot be read at all, the agent says the system is unavailable instead of offering the made-up clinic's services. |

## Quick start: add it to your agent

Already have an eve agent? Install the extension:

```bash
npm install @mintelligence/eve-appointment
```

Then mount it with one file:

```ts
// agent/extensions/appointment.ts
import appointment from "@mintelligence/eve-appointment";

export default appointment({
  google: {
    clientEmail: process.env.GOOGLE_CLIENT_EMAIL,
    privateKey: process.env.GOOGLE_PRIVATE_KEY,
  },
  calendarId: process.env.GOOGLE_CALENDAR_ID,   // leave out: the agent says it cannot check the schedule yet
  configSheetId: process.env.CONFIG_SHEET_ID,   // leave out or "demo": the made-up clinic
});
```

Your agent gets the `appointment__line` channel (webhook at `/eve/v1/line`), the `appointment__list_staff`, `appointment__get_available_slots`, `appointment__review_booking` and `appointment__book_appointment` tools, and the booking instructions. The extension only describes the booking flow; your agent keeps its own identity and model. Set `LINE_CHANNEL_ACCESS_TOKEN` and `LINE_CHANNEL_SECRET` in the agent's environment, and turn off eve's optional default tools with `defaultTools: false` in `agent/agent.ts`, because anyone who adds the account can talk to it.

[`examples/appointment-agent/appointment.config.ts`](examples/appointment-agent/appointment.config.ts) sets every value from environment variables. Every setting is described in [`packages/eve`](packages/eve).

Needs eve 1.4 or later and Node.js 24.

## Deploy the example agent

1. Click **Deploy with Vercel** and sign in.
2. Fill in the values (see [the table below](#values-asked-for-on-deploy)) and deploy. Keep `CONFIG_SHEET_ID` as `demo` to start with the made-up clinic.
3. In LINE Official Account Manager → **Settings → Response settings**, turn on **Webhooks** and turn off **Auto-response messages**, or LINE's canned replies will compete with the agent.
4. In LINE Developers Console → your channel → **Messaging API**, set the **Webhook URL** to `https://<your-domain>/eve/v1/line`, press **Verify**, and turn on **Use webhook**. If Deployment Protection is on for Production, LINE cannot reach the webhook.
5. (Optional) To book into a real calendar, follow [Set up Google Calendar](#set-up-google-calendar).
6. (Optional) To use your own shop's services and hours, follow [Set up shop data](#set-up-shop-data-google-sheet).
7. **Redeploy** after changing variables, then add the bot as a friend with the QR code on the Messaging API tab and ask for a booking.

The CLI way, and what to check afterwards, is in [docs/deploy.md](docs/deploy.md).

### Values asked for on deploy

| Variable | What it is | Where to get it |
|---|---|---|
| `LINE_CHANNEL_SECRET` | Verifies webhook signatures. **Required**: without the LINE values the webhook answers 503 | LINE Developers Console → channel → Basic settings → **Channel secret** |
| `LINE_CHANNEL_ACCESS_TOKEN` | Token for sending LINE messages. **Required** | LINE Developers Console → channel → Messaging API → **Channel access token (long-lived)** → Issue |
| `AI_GATEWAY_API_KEY` | The model key. Give it a spending limit | Vercel → **AI Gateway** → API Keys → Create key, then set a budget ([model selection](docs/configuration.md#model-selection)) |
| `GOOGLE_CLIENT_EMAIL` | The service account that reads the Sheet and writes the calendar | `client_email` in the service account's JSON key ([Set up Google Calendar](#set-up-google-calendar)) |
| `GOOGLE_PRIVATE_KEY` | That service account's key | `private_key` in the same JSON key, the whole value |
| `GOOGLE_CALENDAR_ID` | The calendar that holds bookings | Google Calendar → the calendar's settings → **Integrate calendar** → Calendar ID |
| `CONFIG_SHEET_ID` | The shop-data Sheet; `demo` (pre-filled) = the made-up clinic | The ID in the Sheet's URL ([Set up shop data](#set-up-shop-data-google-sheet)) |

The Google values can stay empty on a first try: the agent still answers, but tells customers it cannot check the schedule yet. Since September 2024 a Messaging API channel can no longer be created directly in LINE Developers Console: create a LINE Official Account in [LINE Official Account Manager](https://manager.line.biz/) and enable the Messaging API from there.

## Set up Google Calendar

Once, in Google Cloud Console and Google Calendar ([full guide](docs/google-calendar.md)):

1. Enable the **Google Calendar API** (and the **Google Sheets API** if you will use your own Sheet).
2. Create a **service account** (no role needed) and download a **JSON key**. Never commit the key file.
3. Create a calendar for bookings, share it with the service account's `client_email` with **Make changes to events**, and copy its **Calendar ID**.
4. Set `GOOGLE_CLIENT_EMAIL`, `GOOGLE_PRIVATE_KEY` and `GOOGLE_CALENDAR_ID`, then **Redeploy**.

Any event not marked **Free** blocks that time, so you can block a lunch break with a normal event.

## Set up shop data (Google Sheet)

([full guide](docs/google-sheet.md))

1. Upload [`templates/business-config-template.xlsx`](templates/business-config-template.xlsx) to Google Drive and save it as a Google Sheet.
2. Fill in the `settings` and `services` tabs, `staff` if each doctor/staff member has their own calendar, and `closures` for special closed/open days. Do not rename the tabs or headers.
3. Share the Sheet with the service account's `client_email` as **Viewer**.
4. Set `CONFIG_SHEET_ID` to the ID in the Sheet's URL and **Redeploy** once. After that, edits to the Sheet apply within 1 minute.

## The example agent

[`examples/appointment-agent/README.md`](examples/appointment-agent/README.md) explains each file in the folder, how one message flows from LINE to Google Calendar, and how to make it your own.

### Environment variables

Every variable is described in [`.env.example`](examples/appointment-agent/.env.example) and [docs/configuration.md](docs/configuration.md). **Never commit `.env.local` or real values.** Required: `LINE_CHANNEL_SECRET` and `LINE_CHANNEL_ACCESS_TOKEN` (without them the webhook answers 503; the rest of the agent still runs), and a model key: `AI_GATEWAY_API_KEY`. For a real calendar: `GOOGLE_CLIENT_EMAIL`, `GOOGLE_PRIVATE_KEY` and `GOOGLE_CALENDAR_ID` (or the older `GOOGLE_SERVICE_ACCOUNT_KEY`, the whole JSON on one line). For your own shop: `CONFIG_SHEET_ID`. Optional: `AI_MODEL`, any `provider/model` id in the AI Gateway catalog. Changes in Vercel take effect after a **Redeploy**.

### Costs

**LINE:** replies are free; pushes count against the LINE Official Account plan's monthly quota. The reply token is kept in the eve session, so any serverless instance can still answer for free within about 50 seconds; an answer that takes longer goes out as a push.

**Model:** billed per token through [AI Gateway](https://vercel.com/docs/ai-gateway/pricing) at the provider's list price; **not yet measured from live use**. Set a budget on the key as the hard spending cap.

**Other services:** the Google Calendar and Sheets APIs are free within their quotas. The Vercel Hobby plan is fine for trying it out, but commercial use requires Pro.

## Develop

Requires **Node.js 24**.

```bash
npm install                                     # the whole workspace
cp examples/appointment-agent/.env.example examples/appointment-agent/.env.local   # LINE values + AI_GATEWAY_API_KEY
npm run dev                                     # eve dev on http://127.0.0.1:2000
cloudflared tunnel --url http://localhost:2000  # LINE only calls HTTPS
```

Then set the channel's Webhook URL to `https://<tunnel>/eve/v1/line` ([LINE setup](docs/line.md)). Without `AI_GATEWAY_API_KEY`, run `npx eve link` once to use the linked Vercel project's AI Gateway access.

| Command | |
|---|---|
| `npm run dev` | Run the example agent locally (builds core first) |
| `npm test` | Unit tests for `packages/core` (free-slot maths, no keys needed) |
| `npm run typecheck` | Type-check the whole workspace |
| `npm run build` | Build core, the extension and the example agent |
| `npm run deploy -w appointment-agent` | Deploy the example agent to Vercel production (`eve deploy`) |

```
packages/
  core/                          @mintelligence/eve-appointment-core · no LINE or eve dependency · unit tested
    src/settings.ts              Google credentials, shop calendar and Sheet ID, set by the app
    src/config.ts                shop data from the Sheet (1-minute cache) or the made-up clinic
    src/config-schema.ts         shop-data shape, defaults and Sheet validation
    src/slots.ts                 free-slot maths (no network)
    src/calendar.ts              Google Calendar: busy times, bookings, the combined calendar
    src/staff.ts                 picks the doctor/staff member and their calendar
    src/holidays.ts              Thai public holidays (6-hour cache) + closures overrides
    src/booking.ts               booking checks shared by review and book
  eve/                           @mintelligence/eve-appointment · the extension an agent mounts
    extension/extension.ts       config: Google credentials, calendar, Sheet, bot name
    extension/channels/line.ts   the LINE channel: cards on tool results, card buttons, "start over"
    extension/tools/             list_staff · get_available_slots · review_booking · book_appointment
    extension/instructions/      booking steps and rules, shop data and the current time every turn
    extension/lib/               the Flex cards and postback encoding
examples/appointment-agent/      the example agent, what the Deploy button installs
  appointment.config.ts          extension settings, read from environment variables
  agent/agent.ts                 the model (AI_MODEL via AI Gateway) and defaultTools: false
  agent/extensions/appointment.ts  mounts the extension with the config above
  agent/instructions.md          persona and tone
  .env.example                   every environment variable
templates/                       the shop-data Sheet template
docs/                            setup guides (English *.md · Thai *.th.md)
```

Built with [eve](https://eve.dev) · Vercel AI SDK 7 and AI Gateway · an eve channel (`defineChannel`) with [`@mintelligence/chat-adapter-line`](https://github.com/mintelligence-dev/chat-adapter-line) · LINE Messaging API · Google Calendar and Sheets APIs · Zod 4 · TypeScript 7.

## Limits

- **Made-up data only.** Messages pass through the model provider (PDPA).
- **One booking at a time per calendar.** Any event not marked Free blocks that time.
- **Cancel or move a booking in the doctor/staff member's own calendar.** Edits in the combined calendar do not sync back, and the agent cannot cancel or move bookings yet.
- **Automated tests cover the free-slot maths in `packages/core` only.** The LINE channel and the tools are checked by hand.

## Contributing

Issues and pull requests are welcome, in English or Thai. Please make sure `npm run typecheck`, `npm test` and `npm run build` pass before opening a PR, and open an issue first for larger changes. Never commit keys or `.env.local`. See [CONTRIBUTING.md](CONTRIBUTING.md) for the rules, the [Code of Conduct](CODE_OF_CONDUCT.md), and [SECURITY.md](SECURITY.md) to report a vulnerability privately.

## Contributors

- [Piito12](https://github.com/Piito12) (Sitthipong Wongpratum): author of the original appointment agent
- The M Intelligence team

## License

[MIT](LICENSE) © 2026 M Intelligence
