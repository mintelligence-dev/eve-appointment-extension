import { defineDynamic, defineInstructions } from "eve/instructions";

import { language } from "../lib/i18n";

// With `language: "en"` the cards and button texts are English, so the model must answer in English
// too. The rules, the shop data and the tool messages stay in Thai; this tells the model to translate.
export default defineDynamic(async () => {
  if (language() !== "en") return null;
  return defineInstructions({
    content:
      "# Language\n\n" +
      "This shop's LINE account runs in English. Always answer in English, whatever language the rules above, " +
      "the shop data or a tool's message are written in: translate them, and never answer in Thai unless the " +
      "customer writes in Thai first. Write dates like \"Thu 11 Dec\" and times like \"14:00\". " +
      "Ask for the customer's name and phone number in English.",
  });
});
