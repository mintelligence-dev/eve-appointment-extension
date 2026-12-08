import { defineExtension } from "eve/extension";
import { z } from "zod";

/**
 * Every Google field is optional, so the agent starts without them: it then
 * tells customers it can't check the calendar yet, and uses the made-up demo
 * clinic when no Sheet is set.
 */
export default defineExtension({
  config: z.object({
    /** The service account that reads the Sheet and writes to the calendars. */
    google: z
      .object({
        clientEmail: z.string().optional(),
        privateKey: z.string().optional(),
        /** The whole JSON key on one line, used when the two fields above are empty. */
        serviceAccountKey: z.string().optional(),
      })
      .default({}),
    /** The shop's calendar: bookings go here without a staff list, and a copy of each with one. */
    calendarId: z.string().optional(),
    /** The Google Sheet with the shop's data. Empty or "demo" uses the made-up demo clinic. */
    configSheetId: z.string().optional(),
    /**
     * The language of the LINE cards, of the text a card button sends, and of the agent's answers.
     * "th" (default) or "en". With "en", pair it with an English shop (a Sheet, or `demo-en`).
     */
    language: z.enum(["th", "en"]).default("th"),
    /** No longer used (the LINE channel no longer goes through Chat SDK). Kept so existing mounts still parse. */
    botName: z.string().default("ผู้ช่วยนัดหมาย"),
  }),
});
