import { z } from "zod";
import { type CapabilityDefinition, toolText } from "./kit";
import { skills } from "./skills.generated";

const WORDS_PER_MINUTE = 230;

export function analyzeText(text: string) {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const sentences = text.split(/[.!?]+(?:\s|$)/).filter((part) => part.trim().length > 0).length;
  const readingMinutes = Math.max(1, Math.round(words / WORDS_PER_MINUTE));
  return { words, sentences, characters: text.length, readingMinutes };
}

/**
 * The capability's identity must match capability.json; a test checks it.
 * Replace the example tool with your agent's tools: keep each one small, give
 * it a clear description, validate input with zod, and return toolError(...)
 * for failures the model should explain to the user.
 */
export const capability: CapabilityDefinition = {
  id: "example-capability",
  name: "Example Capability",
  version: "0.1.0",
  skills,
  registerTools(server) {
    server.registerTool(
      "analyze_text",
      {
        title: "Analyze text",
        description: "Count the words, sentences and characters in a text and estimate its reading time.",
        inputSchema: { text: z.string().min(1).max(50_000).describe("The full text to analyse.") },
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      async ({ text }) => {
        const stats = analyzeText(text);
        return toolText(
          `${stats.words} words, ${stats.sentences} sentences, ${stats.characters} characters; about ${stats.readingMinutes} min to read.`,
          stats,
        );
      },
    );
  },
};
