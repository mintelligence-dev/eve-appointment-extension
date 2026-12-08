import { configureAppointments, getServiceAccount } from "@mintelligence/eve-appointment-core";
import { defineSchedule } from "eve/schedules";

import { appointmentConfig } from "../../appointment.config";

/**
 * For a public demo only: every night, delete the bookings the agent made in the shop's calendar,
 * so the demo calendar never fills up and made-up names and phone numbers don't pile up.
 *
 * Off unless DEMO_RESET_BOOKINGS=true. It only touches events the agent created (marked with the
 * private property source=clinic-appointment-agent), never events a person added by hand, and only
 * in GOOGLE_CALENDAR_ID, not in staff calendars.
 */
const EVENT_SOURCE = "clinic-appointment-agent";

interface EventsPage {
  items?: { id?: string }[];
  nextPageToken?: string;
}

async function deleteAgentBookings(calendarId: string): Promise<number> {
  // Set up the booking library with this app's settings; a schedule runs outside the extension.
  configureAppointments(appointmentConfig);
  const client = getServiceAccount();
  const base = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`;
  const timeMin = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const timeMax = new Date(Date.now() + 90 * 86_400_000).toISOString();

  let deleted = 0;
  let pageToken: string | undefined;
  do {
    const params = new URLSearchParams({
      privateExtendedProperty: `source=${EVENT_SOURCE}`,
      timeMin,
      timeMax,
      singleEvents: "true",
      maxResults: "250",
      ...(pageToken ? { pageToken } : {}),
    });
    const { data } = await client.request<EventsPage>({ url: `${base}?${params}` });
    for (const event of data.items ?? []) {
      if (!event.id) continue;
      await client.request({ url: `${base}/${encodeURIComponent(event.id)}`, method: "DELETE" });
      deleted += 1;
    }
    pageToken = data.nextPageToken;
  } while (pageToken);
  return deleted;
}

export default defineSchedule({
  cron: "0 3 * * *",
  timezone: "Asia/Bangkok",
  async run() {
    if (process.env.DEMO_RESET_BOOKINGS?.trim().toLowerCase() !== "true") return;
    const calendarId = appointmentConfig.calendarId;
    if (!calendarId) {
      console.warn("[demo-reset] DEMO_RESET_BOOKINGS is on but GOOGLE_CALENDAR_ID is not set");
      return;
    }
    const deleted = await deleteAgentBookings(calendarId);
    console.info(`[demo-reset] deleted ${deleted} demo booking(s) from ${calendarId}`);
  },
});
