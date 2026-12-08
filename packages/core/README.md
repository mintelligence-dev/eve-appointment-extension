# @mintelligence/eve-appointment-core

[![npm](https://img.shields.io/npm/v/@mintelligence/eve-appointment-core)](https://www.npmjs.com/package/@mintelligence/eve-appointment-core)

The booking rules of [`@mintelligence/eve-appointment`](https://www.npmjs.com/package/@mintelligence/eve-appointment) on their own, with no LINE or eve dependency.

- **Free times:**
  - `computeAvailableSlots` and `mergeSlotResults` work out free start times from opening hours, a slot step, lead time, a booking window and busy intervals. No network.
  - `dayStatus` tells whether a day is open, with the reason when it isn't.
  - `validateBookingStart` checks one start time.
- **Shop data:** `getConfig` reads the services, staff, opening hours and closures from a Google Sheet, keeps them for a minute, and falls back to the last good copy if the Sheet breaks. `DEFAULT_CONFIG` is a made-up clinic.
- **Holidays:** `getDayCalendar` merges a Google holiday calendar (Thai public holidays by default) with the Sheet's closures.
- **Booking:**
  - `checkBooking` checks the service, staff member, phone number, the shop's rules and that the time is still free, and picks the least busy person for "anyone".
  - `createBooking` writes the event with an ID made from the calendar and the start time, so a retried request never books twice.

```bash
npm install @mintelligence/eve-appointment-core
```

The library never reads `process.env`. Give it the Google service account, the shop's calendar and the Sheet once, before anything else runs:

```ts
import { configureAppointments, getConfig } from "@mintelligence/eve-appointment-core";

configureAppointments({
  google: {
    clientEmail: process.env.GOOGLE_CLIENT_EMAIL,
    privateKey: process.env.GOOGLE_PRIVATE_KEY,
  },
  calendarId: process.env.GOOGLE_CALENDAR_ID,
  configSheetId: process.env.CONFIG_SHEET_ID,
});

const shop = await getConfig();
```

Source and tests are in the [repository](https://github.com/mintelligence-dev/eve-appointment-extension).

## License

[MIT](LICENSE) © 2026 M Intelligence
