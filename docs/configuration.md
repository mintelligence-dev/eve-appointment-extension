# Environment variables and model selection

[← Back to README](../README.md) · [ภาษาไทย](configuration.th.md)

Every value is a secret. **Never commit them.** For local runs, put them in `.env.local` (already ignored by git). For deployments, add them in Vercel → Project → **Settings → Environment Variables** (the Deploy button asks for LINE, Google, `CONFIG_SHEET_ID` and `AI_GATEWAY_API_KEY` when it creates the project).

| Variable | Required | For |
|---|---|---|
| `LINE_CHANNEL_SECRET` | ✅ | Verifying LINE webhook signatures |
| `LINE_CHANNEL_ACCESS_TOKEN` | ✅ | Sending replies to customers |
| `GOOGLE_CLIENT_EMAIL` | Recommended | `client_email` from the service account's JSON key. Used with `GOOGLE_PRIVATE_KEY` to read and book Google Calendar slots and read the Sheet |
| `GOOGLE_PRIVATE_KEY` | Recommended | `private_key` from the same JSON key, from `-----BEGIN PRIVATE KEY-----` to the end |
| `GOOGLE_SERVICE_ACCOUNT_KEY` | Optional | Older form: the whole JSON key on one line, instead of the 2 values above |
| `GOOGLE_CALENDAR_ID` | Recommended | The calendar that holds bookings. If you [split doctors/staff](google-sheet.md#doctors-and-staff-staff-tab), it becomes a combined calendar holding a copy of every booking for the owner (optional) |
| `CONFIG_SHEET_ID` | Optional | The Google Sheet with the shop data (see [Shop data](google-sheet.md)). Empty or `demo` = the made-up clinic; `demo-en` = the same clinic in English. The Deploy button pre-fills `demo`; replace it with your Sheet ID to use your own data |
| `AI_GATEWAY_API_KEY` | ✅ | A Vercel AI Gateway key for the model. Give it a spending limit. On Vercel the deployment's OIDC token also works, without a limit of its own |
| `AI_MODEL` | Optional | Any `provider/model` id in the AI Gateway catalog. Default `anthropic/claude-sonnet-5` |
| `APPOINTMENT_LANGUAGE` | Optional | `th` (default) or `en`: the language of the LINE cards and of the agent's answers. With `en`, use an English shop (your Sheet, or `CONFIG_SHEET_ID=demo-en`) |
| `DEMO_RESET_BOOKINGS` | Optional | Public demos only: `true` deletes the bookings the agent made in `GOOGLE_CALENDAR_ID` every night at 03:00 Bangkok time. Events people added by hand are never touched. Leave empty for a real shop |

> Without the Google values the agent still runs, but tells customers it cannot check the schedule yet. Without the LINE values the agent also runs, but its LINE webhook answers 503 (details below).

### Setting up `.env.local`

Create `.env.local` in `examples/appointment-agent/` (copy `.env.example` there):

```bash
LINE_CHANNEL_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
LINE_CHANNEL_ACCESS_TOKEN=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

| Variable | For | Where to find it |
|---|---|---|
| `LINE_CHANNEL_SECRET` | Checking that a webhook really comes from LINE | LINE Developers Console → channel → **Basic settings** → Channel secret |
| `LINE_CHANNEL_ACCESS_TOKEN` | Sending replies to customers | LINE Developers Console → channel → **Messaging API** → Channel access token (long-lived) → **Issue** |

> Both values are needed for LINE. Without them the dev server still starts, so you can test in the terminal, and `/eve/v1/line` answers 503.

For `GOOGLE_CLIENT_EMAIL`, `GOOGLE_PRIVATE_KEY` and `GOOGLE_CALENDAR_ID`, see [Google Calendar setup](google-calendar.md).

### Model selection

The model goes through [Vercel AI Gateway](https://vercel.com/docs/ai-gateway), like the other eve extension examples: one key reaches every provider in the catalog.

| Variable | Default | Example |
|---|---|---|
| `AI_GATEWAY_API_KEY` | – | Vercel → **AI Gateway** → API Keys → Create key |
| `AI_MODEL` | `anthropic/claude-sonnet-5` | `anthropic/claude-haiku-5.5` (cheaper), `openai/gpt-5.6-luna`, `google/…` (needs the `provider/` prefix) |

- **Set a budget on the key** (AI Gateway → Budgets) as the hard spending cap, and leave auto top-up off. Anyone who adds the LINE OA can talk to the agent.
- Usage is billed per token at the provider's list price, through the Vercel account that owns the key.
- **On Vercel without a key**, the deployment's OIDC token is used. It works, but it has no spending limit of its own.
- **Locally without a key**, run `npx eve link` once: the pulled env has a `VERCEL_OIDC_TOKEN` that expires after about 12 hours (run it again then).
- `AI_MODEL` is read when eve builds the agent. Restart `npm run dev` after changing env values, and Redeploy on Vercel.
