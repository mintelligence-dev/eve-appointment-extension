// Postback data for the Flex buttons, in the format @mintelligence/chat-adapter-line decodes back into
// bot.onAction(actionId) with event.value. The values here are short ids, dates and times, so they always
// fit LINE's 300-character limit inline and no state adapter is needed to park them.

import { encodePostbackData } from "@mintelligence/chat-adapter-line";

export function postbackData(actionId: string, value: string): Promise<string> {
  return encodePostbackData(actionId, value, null);
}
