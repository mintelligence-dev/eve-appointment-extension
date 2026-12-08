# eve Appointment Extension

An AI booking assistant on LINE for appointment-based businesses (clinics, barbers, spas…). It books into Google Calendar, and each shop is configured from a Google Sheet with no code changes. Built on [eve](https://eve.dev).

Use it in one of two ways: deploy the ready-made agent in this repository with the button below, or [mount the extension](#use-it-in-your-own-eve-agent) in an eve agent you already have.

[![CI](https://github.com/mintelligence-dev/eve-appointment-extension/actions/workflows/ci.yml/badge.svg)](https://github.com/mintelligence-dev/eve-appointment-extension/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@mintelligence/eve-appointment?label=npm%20%40mintelligence%2Feve-appointment)](https://www.npmjs.com/package/@mintelligence/eve-appointment)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![eve](https://img.shields.io/badge/eve-1.5-black)](https://eve.dev)
[![Node](https://img.shields.io/badge/Node-24.x-5fa04e?logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)

> Renamed: the packages were `@eve-appointment-extension/eve` and `@eve-appointment-extension/core`; they are now `@mintelligence/eve-appointment` and `@mintelligence/eve-appointment-core`, the same code. The old names are deprecated on npm.
[![LINE](https://img.shields.io/badge/LINE-Messaging%20API-06c755?logo=line&logoColor=white)](https://developers.line.biz/en/docs/messaging-api/)

**English** · [ภาษาไทย](README.th.md)

> **This is a PoC. Use made-up data only, never real customer data:** messages pass through the model provider (PDPA).

Deploy your own copy. The button asks for your LINE channel, Google service account and calendar, and an AI key ([step by step](docs/deploy.md)):

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fmintelligence-dev%2Feve-appointment-extension&root-directory=examples%2Fappointment-agent&project-name=clinic-appointment&repository-name=clinic-appointment&env=LINE_CHANNEL_SECRET,LINE_CHANNEL_ACCESS_TOKEN,GOOGLE_CLIENT_EMAIL,GOOGLE_PRIVATE_KEY,GOOGLE_CALENDAR_ID,CONFIG_SHEET_ID,AI_PROVIDER,AI_API_KEY&envDefaults=%7B%22CONFIG_SHEET_ID%22%3A%22demo%22%2C%22AI_PROVIDER%22%3A%22anthropic%22%7D&envDescription=LINE%20Messaging%20API%20credentials%2C%20Google%20service%20account%2C%20Google%20Calendar%20ID%2C%20shop-data%20Google%20Sheet%20ID%20%28or%20demo%29%2C%20and%20an%20AI%20key.%20AI_PROVIDER%20is%20anthropic%2C%20openai%20or%20gateway.&envLink=https%3A%2F%2Fgithub.com%2Fmintelligence-dev%2Feve-appointment-extension%2Fblob%2Fmain%2Fdocs%2Fconfiguration.md)

## What it does

1. **Takes bookings in LINE.** Customers pick a service, a doctor/staff member and a time from Flex cards, then review a summary before confirming.
2. **Books into Google Calendar.** Free slots come from real events, double bookings are prevented, and each doctor/staff member can have their own calendar.
3. **Configures the shop from a Google Sheet:** name, services, opening hours, closed days and shop-specific rules. Edits apply within 1 minute, with no redeploy.
4. **Closes on Thai public holidays automatically**, with per-day closed/open overrides in the `closures` tab.
5. **Works with several AI providers:** set `AI_PROVIDER` to Anthropic · OpenAI · Vercel AI Gateway and add `AI_API_KEY`, or use a ChatGPT subscription for local testing.

## Docs

| Topic | What it covers |
|---|---|
| [Environment variables and model selection](docs/configuration.md) | Every secret · `.env.local` · provider order |
| [LINE setup](docs/line.md) | OA Manager · cloudflared tunnel · Webhook URL · troubleshooting |
| [Google Calendar setup](docs/google-calendar.md) | Service Account · sharing calendars · slot rules · troubleshooting |
| [Shop data (Google Sheet)](docs/google-sheet.md) | Template · `settings` `services` `staff` `closures` tabs · troubleshooting |
| [Deploy to Vercel](docs/deploy.md) | Deploy button · CLI · after deploying |

Each guide has an English page and a Thai page (`*.th.md`). This file is a summary.

## Requirements

| You need | For |
|---|---|
| Node.js **24.x** | Running eve (Homebrew: `brew install node@24`) |
| A LINE Official Account with the Messaging API on | Talking to customers · always required, even for terminal-only testing |
| A Google Cloud project + Service Account | Reading/writing Calendar and reading the Sheet |
| A ChatGPT account or a model API key | Without a key, local testing uses a ChatGPT subscription |
| `cloudflared` | Tunnelling LINE webhooks to your machine (`brew install cloudflared`) |
| A Vercel account | Deploying |

## Getting started

```bash
npm install
cp examples/appointment-agent/.env.example examples/appointment-agent/.env.local # add LINE_CHANNEL_SECRET and LINE_CHANNEL_ACCESS_TOKEN
npm run dev                      # dev server at http://127.0.0.1:2000
```

- **First run without a model key:** type `/login` in the TUI → choose **ChatGPT Subscription** → log in in the browser, then chat with the agent in the terminal. eve reloads when files in `examples/appointment-agent/agent/` or `packages/` change.
- **Chat through LINE:** open a tunnel with `cloudflared tunnel --url http://localhost:2000` and set the Webhook URL to `<URL>/eve/v1/line`. See [LINE setup](docs/line.md).
- **Book into a real calendar:** set `GOOGLE_CLIENT_EMAIL`, `GOOGLE_PRIVATE_KEY` and `GOOGLE_CALENDAR_ID`. See [Google Calendar setup](docs/google-calendar.md). Without them the agent still runs but tells customers it cannot check the schedule yet.
- **Your own shop data:** set `CONFIG_SHEET_ID`. See [Shop data](docs/google-sheet.md). Without it the agent uses a made-up clinic, "คลินิกทำหน้า".

## Environment variables

| Variable | Required | For |
|---|---|---|
| `LINE_CHANNEL_SECRET` · `LINE_CHANNEL_ACCESS_TOKEN` | ✅ | Verifying webhook signatures and sending replies |
| `GOOGLE_CLIENT_EMAIL` · `GOOGLE_PRIVATE_KEY` · `GOOGLE_CALENDAR_ID` | Recommended | Reading free slots and booking |
| `CONFIG_SHEET_ID` | Optional | The shop-data Google Sheet. Empty or `demo` = the made-up clinic (the Deploy button pre-fills `demo`) |
| `AI_PROVIDER` · `AI_API_KEY` | ✅ when deploying | `anthropic` · `openai` · `gateway` and that provider's key (`gateway` reaches many providers with one key) |
| `AI_MODEL` | Optional | Changes the model, e.g. `claude-haiku-5.5` or `anthropic/claude-sonnet-5` (gateway) |

Every value is a secret. **Never commit them.** Where to find each value and how the model is chosen: [docs/configuration.md](docs/configuration.md).

## Commands

| Command | |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Dev server + TUI at `http://127.0.0.1:2000` |
| `npm run typecheck` | Build the packages and type-check everything with `tsc` |
| `npm test` | Run the unit tests (free-slot maths, no keys needed) |
| `npm run build` | Build `core`, then the agent and extension with eve |
| `cd examples/appointment-agent && npx eve deploy --non-interactive --yes` | Deploy to Vercel · see [docs/deploy.md](docs/deploy.md) |

## Use it in your own eve agent

The booking assistant is the eve extension [`@mintelligence/eve-appointment`](packages/eve). Install it and mount it with a file under `agent/extensions/`:

```bash
npm install @mintelligence/eve-appointment
```

```ts
// agent/extensions/appointment.ts
import appointment from "@mintelligence/eve-appointment";

export default appointment({
  google: {
    clientEmail: process.env.GOOGLE_CLIENT_EMAIL,
    privateKey: process.env.GOOGLE_PRIVATE_KEY,
  },
  calendarId: process.env.GOOGLE_CALENDAR_ID,
  configSheetId: process.env.CONFIG_SHEET_ID,
});
```

The agent gets the LINE channel at `/eve/v1/line`, the four booking tools (`appointment__list_staff`, `appointment__get_available_slots`, `appointment__review_booking`, `appointment__book_appointment`) and the booking instructions. [packages/eve/README.md](packages/eve/README.md) lists every setting. The booking rules without eve or LINE are in [`@mintelligence/eve-appointment-core`](packages/core).

## Project layout

```
packages/
├── core/                         # @mintelligence/eve-appointment-core: booking rules, no eve or LINE
│   ├── src/
│   │   ├── settings.ts           # Google credentials, shop calendar and Sheet ID, set by the app
│   │   ├── config.ts             # loads shop data from the Sheet (1-minute cache) or defaults
│   │   ├── config-schema.ts      # shop-data shape, defaults and Sheet validation
│   │   ├── google.ts             # Service Account shared by Calendar and Sheets
│   │   ├── slots.ts              # free-slot maths (no network)
│   │   ├── calendar.ts           # Google Calendar client
│   │   ├── staff.ts              # picks the doctor/staff member and their calendar
│   │   ├── holidays.ts           # holiday calendar (6-hour cache) + closures overrides
│   │   └── booking.ts            # booking checks shared by review and book
│   └── test/                     # unit tests that need no network (npm test)
└── eve/                          # @mintelligence/eve-appointment: the eve extension
    └── extension/
        ├── extension.ts          # mount settings
        ├── instructions/         # booking steps and rules, shop data and the current time every turn
        ├── channels/line.ts      # LINE channel via Chat SDK → webhook /eve/v1/line
        ├── tools/                # list_staff · get_available_slots · review_booking · book_appointment
        └── lib/*-flex.ts         # LINE cards: pick a person / pick a time / booking summary
examples/
└── appointment-agent/            # the example agent the Deploy button installs (Vercel root directory)
    ├── appointment.config.ts     # extension settings, read from environment variables
    └── agent/
        ├── agent.ts              # picks the model from the available API keys
        ├── instructions.md       # persona and tone
        ├── channels/eve.ts       # eve HTTP session API + TUI
        └── extensions/appointment.ts  # mounts the extension with appointment.config.ts
docs/                             # setup guides (English *.md · Thai *.th.md)
templates/
└── business-config-template.xlsx # shop-data template to upload as a Google Sheet
```

## Known limitations

- **Made-up data only.** Never enter real names, phone numbers or customer data: messages pass through the model provider (PDPA).
- **Chat SDK state lives in memory** and is lost on restart. Production needs durable state (Redis/Upstash): the LINE adapter keeps reply tokens and handled event IDs there, and an instance that can't see the reply token sends with the metered Push API instead.
- **One booking at a time per calendar.** Any event not marked Free blocks that time.
- **Cancel or move a booking in the doctor/staff member's own calendar.** Edits in the combined calendar do not sync back.
- Model costs depend on the provider in use.

## Tech stack

[eve](https://eve.dev) · TypeScript · Node 24 · [Vercel Chat SDK](https://eve.dev/docs/channels/chat-sdk) + [`@mintelligence/chat-adapter-line`](https://github.com/mintelligence-dev/chat-adapter-line) · Google Calendar API · Google Sheets API · Vercel

## Learn more

- [eve documentation](https://eve.dev/docs)
- [eve Chat SDK channel](https://eve.dev/docs/channels/chat-sdk)
- [LINE Messaging API](https://developers.line.biz/en/docs/messaging-api/)
- [@mintelligence/chat-adapter-line](https://github.com/mintelligence-dev/chat-adapter-line)

## Contributing

Issues and pull requests are welcome, in English or Thai. Run `npm run typecheck`, `npm test` and `npm run build` before opening a pull request, and open an issue first for larger changes. Never commit keys or `.env.local`. See [CONTRIBUTING.md](CONTRIBUTING.md) for the rules, the [Code of Conduct](CODE_OF_CONDUCT.md), and [SECURITY.md](SECURITY.md) to report a vulnerability privately.

## Contributors

- [Piito12](https://github.com/Piito12) (Sitthipong Wongpratum): author of the original appointment agent
- The M Intelligence team

## License

[MIT](LICENSE) © 2026 M Intelligence
