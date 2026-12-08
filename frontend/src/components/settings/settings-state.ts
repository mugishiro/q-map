import type { SavedApiKey, UserSettings } from "../../types";
import { llmProviders, type LlmProvider } from "../../llm-providers";

export function settingsKeys(settings: UserSettings | null): SavedApiKey[] {
  if (settings?.apiKeys) return settings.apiKeys;
  if (!settings?.apiKeyMasked || !settings.llmProvider) return [];
  const provider = llmProviders[settings.llmProvider];
  return [{ id: "legacy", name: provider.label, llmProvider: settings.llmProvider,
    model: settings.model || provider.model, apiKeyMasked: settings.apiKeyMasked }];
}

export function activeKeyId(settings: UserSettings | null): string | null {
  return settings?.activeApiKeyId !== undefined ? settings.activeApiKeyId : settings?.apiKeyMasked ? "legacy" : null;
}

export function nextKeyName(keys: SavedApiKey[], provider: LlmProvider): string {
  const names = new Set(keys.map((key) => key.name));
  let number = 1;
  while (names.has(`${llmProviders[provider].label} ${number}`)) number++;
  return `${llmProviders[provider].label} ${number}`;
}
