# Changelog

Changes that matter to people who install the packages or deploy the example agent. Versions follow [Semantic Versioning](https://semver.org).

## 0.4.0 (`@mintelligence/eve-appointment`)

- **Redesigned LINE cards.** The agent's words now go out as a normal text message, followed by a short card that holds only the booking. Both go in the same free reply.
  - **Pick a time:** a carousel with one card per day, at most 5 days. Times appear as tappable chips grouped into morning, afternoon and evening.
  - **Who would you like?:** a list of people, then "anyone available".
  - **Review your booking:** the date and time shown large, the details, a Confirm button and a quieter Change link.
  - **You're booked:** the same layout in green, with an **Add to Google Calendar** button.
- The postback format is unchanged, so cards already sent still work.
- **No silent failures.** When a turn fails, for example because the model provider is down, AI Gateway is out of credit or the call times out, the customer gets a short apology asking them to try again. Before, they got no answer at all. The same happens when the session itself fails.
- **No dead end on a closed or full day.** When the days asked for have no free time, because of a holiday, a weekly closing day or a full calendar, `get_available_slots` looks at the following week. It returns up to 3 of the nearest free days (`alternativeDays: true`), so the customer still gets a time card. The booking rules now tell the model to call the tool even when the shop data says the day is closed.

## 0.3.0 (`@mintelligence/eve-appointment`) and 0.2.0 (`@mintelligence/eve-appointment-core`)

- **English mode.** The extension takes `language: "th" | "en"` (default `"th"`). With `"en"`:
  - the cards (pick a person, pick a time, review, booked) and the text a card button sends to the agent are in English;
  - the date format becomes English;
  - an instruction tells the model to answer in English and translate the Thai rules and tool messages.
- **"start over" and "reset"** now clear the chat too.
- **Core: `configSheetId: "demo-en"`** is the made-up clinic in English ("Glow Skin Clinic (Demo)"). `DEFAULT_CONFIG_EN` is exported.
- **Example:**
  - `APPOINTMENT_LANGUAGE` sets the language.
  - The opt-in `agent/schedules/demo-reset.ts` (`DEMO_RESET_BOOKINGS=true`) deletes the agent's bookings in the shop calendar every night at 03:00 Bangkok time, for public demos.
- The default Thai output is unchanged.

## 0.2.0 (`@mintelligence/eve-appointment`)

- **The LINE channel is now an eve channel (`defineChannel`) instead of a Chat SDK bridge**, the same way as the quotation example. The reply token, the customer's id and the card waiting for the agent's reply live in the eve session's channel state, and eve drops redelivered webhooks through `idempotencyKey`. State no longer lives in memory: it survives restarts and cold starts, every serverless instance sees it, and no Redis is needed.
- Answers go out with the free Reply API whenever the reply token is still fresh (about 50 seconds), from any instance.
- LINE's loading animation shows while the agent works.
- "เริ่มใหม่" ends the chat's session by its address, so it works after a restart too. A redelivered copy is ignored.
- Without `LINE_CHANNEL_SECRET` and `LINE_CHANNEL_ACCESS_TOKEN` the agent now starts and builds; only `/eve/v1/line` answers 503.
- Group and room messages are ignored; bookings are one-to-one chats.
- The webhook path stays `/eve/v1/line`. Chats open before the upgrade start a fresh session.
- `botName` is no longer used; it is still accepted so existing mounts keep working. `@chat-adapter/state-memory` is no longer a dependency.
- `@mintelligence/eve-appointment-core` did not change (still 0.1.0).

## Unreleased (repository)

- The agent the Deploy button installs moved from the repository root to [`examples/appointment-agent`](examples/appointment-agent), like the other eve extension repositories. The Deploy button sets the Vercel Root Directory for you. **A Vercel project already linked to this repository must set Root Directory to `examples/appointment-agent`**, or its next deploy fails. The environment variables are the same.
- `examples/appointment-agent/appointment.config.ts` holds the extension settings, read from environment variables. `.env.local` now lives in `examples/appointment-agent/`.
- The example agent's model now goes through Vercel AI Gateway, like the other eve extension examples. Set `AI_GATEWAY_API_KEY` (and optionally `AI_MODEL`, a `provider/model` id; default `anthropic/claude-sonnet-5`). `AI_PROVIDER`, `AI_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY` and local ChatGPT login are no longer read. **An existing deployment must add `AI_GATEWAY_API_KEY` and redeploy** (on Vercel the OIDC token works without it, with no spending limit of its own).
- The packages did not change.

## New package names

The packages moved to M Intelligence's npm scope, `@mintelligence`, like the company's other open-source packages:

| Before | Now |
|---|---|
| `@eve-appointment-extension/eve` | `@mintelligence/eve-appointment` |
| `@eve-appointment-extension/core` | `@mintelligence/eve-appointment-core` |

The first release under the new names is 0.1.0 of both, the same code as the old 0.1.0. The old packages stay on npm, deprecated, with a pointer to the new names. To move, replace the package names in `package.json` and in your imports; nothing else changes.

## 0.1.0

First release on npm, as `@eve-appointment-extension/eve` and `@eve-appointment-extension/core`.
