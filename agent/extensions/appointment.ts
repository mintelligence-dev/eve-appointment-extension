import appointment from "@mintelligence/eve-appointment";

// Mounts the booking extension: the LINE channel (webhook /eve/v1/line), the booking tools
// (appointment__list_staff, appointment__get_available_slots, appointment__review_booking,
// appointment__book_appointment) and the booking instructions. The environment variables are the
// ones the Deploy button asks for; docs/configuration.md describes each.
export default appointment({
  google: {
    clientEmail: process.env.GOOGLE_CLIENT_EMAIL,
    privateKey: process.env.GOOGLE_PRIVATE_KEY,
    serviceAccountKey: process.env.GOOGLE_SERVICE_ACCOUNT_KEY,
  },
  calendarId: process.env.GOOGLE_CALENDAR_ID,
  configSheetId: process.env.CONFIG_SHEET_ID,
});
