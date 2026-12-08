/**
 * Settings for the appointment extension. agent/extensions/appointment.ts mounts the extension
 * with them. Every value comes from an environment variable (see .env.example and
 * docs/configuration.md); all of them are optional, so the agent still starts with the made-up
 * demo clinic when the Google values are missing.
 */

const env = (name: string): string | undefined => process.env[name]?.trim() || undefined;

export const appointmentConfig = {
  google: {
    clientEmail: env("GOOGLE_CLIENT_EMAIL"),
    privateKey: env("GOOGLE_PRIVATE_KEY"),
    /** The whole JSON key on one line, used when the two fields above are empty. */
    serviceAccountKey: env("GOOGLE_SERVICE_ACCOUNT_KEY"),
  },
  calendarId: env("GOOGLE_CALENDAR_ID"),
  /** Empty or "demo" uses the made-up demo clinic; "demo-en" is the same clinic in English. */
  configSheetId: env("CONFIG_SHEET_ID"),
  /** "th" (default) or "en": the language of the LINE cards and of the agent's answers. */
  language: env("APPOINTMENT_LANGUAGE") === "en" ? ("en" as const) : ("th" as const),
};
