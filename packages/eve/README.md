# @mintelligence/eve-appointment

[![npm](https://img.shields.io/npm/v/@mintelligence/eve-appointment)](https://www.npmjs.com/package/@mintelligence/eve-appointment)

An [eve](https://eve.dev) extension that takes appointments on LINE for clinics, barbers, spas and other shops that work by booking. Customers pick a service, a doctor or staff member and a free time from Flex cards, check a summary, and confirm; the booking goes into Google Calendar. The shop's services, staff, opening hours and closures come from a Google Sheet, so a shop changes them without touching code. LINE runs through [`@mintelligence/chat-adapter-line`](https://github.com/mintelligence-dev/chat-adapter-line).

```bash
npm install @mintelligence/eve-appointment
```

Needs eve 1.5 or later and Node.js 24. Source, the ready-to-deploy agent, the Sheet template and the setup guides (English and Thai) are in the [repository](https://github.com/mintelligence-dev/eve-appointment-extension).

## Mount it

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

Set `LINE_CHANNEL_ACCESS_TOKEN` and `LINE_CHANNEL_SECRET` in the agent's environment; the channel reads them on each webhook and answers 503 without them. Point the LINE channel's webhook at `https://<deployment>/eve/v1/line`.

The file name is the prefix. Mounted as `appointment.ts`, the agent gets:

| Contribution | Name | What it does |
|---|---|---|
| Channel | `appointment__line` | LINE webhook at `/eve/v1/line`. Shows the card for the last tool under the agent's reply, turns taps on the cards into messages to the agent, and clears the chat when the customer types "เริ่มใหม่". An eve channel (`defineChannel`): the reply token and the waiting card live in the eve session, and redelivered webhooks are dropped by `idempotencyKey`, so it needs no Redis. |
| Tool | `appointment__list_staff` | Doctors or staff who offer a service; a pick-a-person card when the customer should choose. |
| Tool | `appointment__get_available_slots` | Free start times from Google Calendar, with closed days and special hours; a pick-a-time card. |
| Tool | `appointment__review_booking` | Checks the details and that the time is still free, without booking; a summary card with a confirm button. |
| Tool | `appointment__book_appointment` | Checks the calendar again and books. With "anyone", it moves to another free person if the first was just taken. |
| Instructions | `1-booking.md`, `2-business.ts`, `3-current-time.ts` | The booking steps and rules, the shop's data, and the date and time in Bangkok, every turn. They don't set the agent's identity: give it one in your own instructions. |

Turn off eve's optional default tools in `agent/agent.ts` (`defaultTools: false`) unless your agent needs them: anyone who adds the account can talk to it.

## Settings

| Setting | Default | |
|---|---|---|
| `google.clientEmail`, `google.privateKey` | none | The service account's `client_email` and `private_key`. Literal `\n` in the key is fine. |
| `google.serviceAccountKey` | none | The whole JSON key on one line, used when the two above are empty. |
| `calendarId` | none | The shop's calendar. Without a staff list, bookings go here; with one, it gets a copy of each booking. |
| `configSheetId` | none | The Google Sheet with the shop's data. Empty or `demo` uses a made-up clinic; `demo-en` is the same clinic in English (core 0.2.0 or later). |
| `language` | `th` | `th` or `en`: the language of the cards, of the text a card button sends, and of the agent's answers. With `en`, use an English shop (a Sheet, or `demo-en`). Since 0.3.0. |
| `botName` | `ผู้ช่วยนัดหมาย` | No longer used since 0.2.0; kept so existing mounts still parse. |

Every Google setting is optional, so the agent starts without them and tells customers it can't check the calendar yet. Share the calendars with the service account ("Make changes to events") and the Sheet with it as Viewer.

## Known limits

- One booking at a time per calendar. Any event not marked Free blocks that time.
- Cancel or move a booking in the doctor's or staff member's own calendar. The shop's combined calendar is only a copy.

## License

[MIT](LICENSE) © 2026 M Intelligence
