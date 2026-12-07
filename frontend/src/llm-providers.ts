import type { UserSettings } from "./types";

export type LlmProvider = NonNullable<UserSettings["llmProvider"]>;

// Model IDs checked against each provider's model documentation.
export const llmProviders = {
  openai: { label: "OpenAI", model: "gpt-4o-mini", keysUrl: "https://platform.openai.com/api-keys", keyPlaceholder: "sk-…" },
  openrouter: { label: "OpenRouter", model: "openai/gpt-4o-mini", keysUrl: "https://openrouter.ai/settings/keys", keyPlaceholder: "sk-or-…" },
  anthropic: { label: "Anthropic", model: "claude-haiku-5-5", keysUrl: "https://platform.claude.com/keys/api-keys", keyPlaceholder: "sk-ant-…" },
  gemini: { label: "Gemini", model: "gemini-3.5-flash-lite", keysUrl: "https://aistudio.google.com/apikey", keyPlaceholder: "AIza…" },
} satisfies Record<LlmProvider, { label: string; model: string; keysUrl: string; keyPlaceholder: string }>;

export const modelForProvider = (provider: LlmProvider, model?: string | null) =>
  !model || (provider !== "openai" && model === "gpt-4o-mini") ? llmProviders[provider].model : model;
