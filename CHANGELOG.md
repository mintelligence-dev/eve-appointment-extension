# Changelog

Changes that matter to people who install the packages or deploy the example agent. Versions follow [Semantic Versioning](https://semver.org).

## Unreleased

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
