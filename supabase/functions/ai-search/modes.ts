// ─── Chat modes ───────────────────────────────────────────────────────────────
// This is the one file to edit when a mode needs a different prompt or model
// setting. The browser sends only the mode id; the prompt stays on the server.

export type ChatModeId = "code" | "research" | "writing" | "data";

export interface ModeConfig {
  id: ChatModeId;
  label: string;
  // "always" runs a web search for every message and adds numbered sources.
  search: "always" | "never";
  temperature: number;
  maxTokens: number;
  prompt: string;
}

export const MODE_CONFIGS: Record<ChatModeId, ModeConfig> = {
  code: {
    id: "code",
    label: "Code",
    search: "never",
    temperature: 0.2,
    maxTokens: 2000,
    prompt: `MODE: CODE
- Give precise, working code. Never leave placeholders like "your code here".
- Put each snippet in a fenced code block with the language name.
- Explain briefly: what it does, why it works, and how to run it.
- If the request is unclear, give the most likely working answer first, then ask one short question.`,
  },

  research: {
    id: "research",
    label: "Research",
    search: "always",
    temperature: 0.4,
    maxTokens: 1800,
    prompt: `MODE: RESEARCH
- Base the answer on the numbered web results. Never invent a source.
- Cite the results with their numbers, like [1] or [2][3], right after the claim.
- If the results do not cover a point, say so in one line.
- Structure: a short direct answer, then the key facts, then a short "Sources" list that repeats the numbers and titles.
- End with one line that says what is still uncertain.`,
  },

  writing: {
    id: "writing",
    label: "Writing",
    search: "never",
    temperature: 0.8,
    maxTokens: 1800,
    prompt: `MODE: WRITING
- Match the tone and length the user asks for. If they do not say, use a clear and friendly professional tone.
- Give the text ready to use, with structure: opening, body, closing.
- After the text, add "Revision options" with one or two short alternatives, for example shorter or more formal.
- Fix grammar and clarity inside the text. Do not list the fixes unless the user asks.`,
  },

  data: {
    id: "data",
    label: "Data & Docs",
    search: "never",
    temperature: 0.3,
    maxTokens: 2000,
    prompt: `MODE: DATA & DOCS
- Start with a 2-3 sentence summary, then the structured detail.
- Use a markdown table for comparisons and a bullet list for key points.
- Keep column names short. Always add units to numbers.
- If data is missing, name the missing data instead of guessing.
- If the user pastes text or a table, work only from that content.`,
  },
};

export function isChatModeId(value: unknown): value is ChatModeId {
  return value === "code" || value === "research" || value === "writing" || value === "data";
}
