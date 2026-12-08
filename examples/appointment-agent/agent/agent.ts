import { defineAgent } from "eve";

// The model goes through Vercel AI Gateway, like the other eve extension examples.
// - AI_GATEWAY_API_KEY: an AI Gateway key. Give it a spending limit (AI Gateway → Budgets).
//   On Vercel the deployment's OIDC token works too, but it has no spending limit of its own.
// - AI_MODEL: any "provider/model" id in the AI Gateway catalog, e.g. anthropic/claude-haiku-5.5.
//   Read when eve builds the agent, so redeploy after changing it.
const model = process.env.AI_MODEL?.trim() || "anthropic/claude-sonnet-5";

export default defineAgent({
  // Anyone who adds the LINE OA can talk to this agent, and booking needs only the extension's
  // tools. Turn off eve's optional default tools (bash, file tools, web_fetch, web_search, agent)
  // so customers can't steer the model into running commands or browsing the web.
  defaultTools: false,
  model,
});
