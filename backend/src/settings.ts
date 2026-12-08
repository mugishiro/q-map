import type AWS from "aws-sdk";
import { AppError } from "./errors";

interface UserSettings {
  userId: string;
  apiKeyEncrypted?: string;
  llmProvider?: LLMProvider;
  model?: string;
  apiKeys?: StoredApiKey[];
  activeApiKeyId?: string | null;
  revision?: number;
}

interface StoredApiKey {
  id: string;
  name: string;
  llmProvider: LLMProvider;
  apiKeyEncrypted: string;
  apiKeyMasked?: string;
  model: string;
}

type LLMProvider = "openai" | "openrouter" | "anthropic" | "gemini";

export type SettingsInput = {
  action?: string; keyId?: string; name?: string; llmProvider?: LLMProvider;
  model?: string; apiKey?: string; activate?: boolean;
};
type Dependencies = {
  ddb: AWS.DynamoDB.DocumentClient;
  kms: AWS.KMS;
  tableName: string;
  keyArn: string;
  newId: () => string;
  now: () => string;
};

export function createSettingsService(deps: Dependencies) {
  const { ddb, kms, newId, now: nowIso } = deps;
  const USER_SETTINGS_TABLE = deps.tableName;
  const KMS_KEY_ARN = deps.keyArn;
  const API_KEY_CACHE_TTL_MS = Number(process.env.LLM_API_KEY_CACHE_TTL_MS) || 5 * 60 * 1000;
  interface ApiKeyCacheEntry {
    apiKey: string;
    ciphertext: string;
    expiresAt: number;
  }
  const apiKeyCache = new Map<string, ApiKeyCacheEntry>();

  const getCachedApiKey = (userId: string, ciphertext: string) => {
    const entry = apiKeyCache.get(userId);
    if (!entry) return null;
    if (Date.now() >= entry.expiresAt || entry.ciphertext !== ciphertext) {
      apiKeyCache.delete(userId);
      return null;
    }
    return entry.apiKey;
  };

  const cacheApiKey = (userId: string, apiKey: string, ciphertext: string) => {
    apiKeyCache.set(userId, { apiKey, ciphertext, expiresAt: Date.now() + API_KEY_CACHE_TTL_MS });
  };

  const resolveApiKey = async (userId: string, ciphertext: string) => {
    const cached = getCachedApiKey(userId, ciphertext);
    if (cached) return cached;
    const plaintext = await decryptApiKey(ciphertext);
    cacheApiKey(userId, plaintext, ciphertext);
    return plaintext;
  };

  const maskApiKey = (apiKey: string) => {
    if (!apiKey) return null;
    if (apiKey.length <= 6) return "******";
    return `${apiKey.slice(0, 4)}****${apiKey.slice(-2)}`;
  };

  const encryptApiKey = async (apiKey: string) => {
    if (!KMS_KEY_ARN) {
      throw new AppError("KMS_KEY_MISSING", "KMS_KEY_ARN is not configured.", 500);
    }
    const res = await kms
      .encrypt({
        KeyId: KMS_KEY_ARN,
        Plaintext: apiKey,
      })
      .promise();
    return res.CiphertextBlob?.toString("base64") ?? "";
  };

  const readUserSettings = async (userId: string) => {
    const res = await ddb
      .get({ TableName: USER_SETTINGS_TABLE, Key: { userId }, ConsistentRead: true })
      .promise();
    return (res.Item as UserSettings | undefined) ?? null;
  };

  const decryptApiKey = async (ciphertext: string) => {
    const res = await kms
      .decrypt({ CiphertextBlob: Buffer.from(ciphertext, "base64") })
      .promise();
    return res.Plaintext?.toString("utf8") ?? "";
  };

  const ALLOWED_LLM_PROVIDERS: LLMProvider[] = ["openai", "openrouter", "anthropic", "gemini"];
  const DEFAULT_LLM_MODELS: Record<LLMProvider, string> = {
    openai: "gpt-4o-mini",
    openrouter: "openai/gpt-4o-mini",
    anthropic: "claude-haiku-5-5",
    gemini: "gemini-3.5-flash-lite",
  };

  // Older accounts keep their existing key until their next settings change.
  const savedKeys = (settings: UserSettings | null): StoredApiKey[] => {
    if (settings?.apiKeys) return settings.apiKeys.map((key) => ({ ...key }));
    if (!settings?.apiKeyEncrypted) return [];
    const llmProvider = settings.llmProvider || "openai";
    return [{ id: "legacy", name: llmProvider, llmProvider, apiKeyEncrypted: settings.apiKeyEncrypted, model: settings.model || DEFAULT_LLM_MODELS[llmProvider] }];
  };
  const activeKeyId = (settings: UserSettings | null) => settings?.apiKeys
    ? settings.activeApiKeyId ?? null : settings?.apiKeyEncrypted ? "legacy" : null;
  const selectedKey = (settings: UserSettings | null, id?: string) => savedKeys(settings).find((key) => key.id === (id ?? activeKeyId(settings)));
  const publicSettings = async (settings: UserSettings | null) => {
    const apiKeys = await Promise.all(savedKeys(settings).map(async (key) => ({
      id: key.id, name: key.name, llmProvider: key.llmProvider, model: key.model,
      apiKeyMasked: key.apiKeyMasked || maskApiKey(await resolveApiKey(settings!.userId, key.apiKeyEncrypted)),
    })));
    const active = apiKeys.find((key) => key.id === activeKeyId(settings));
    return { llmProvider: active?.llmProvider ?? settings?.llmProvider ?? null, model: active?.model ?? settings?.model ?? null,
      apiKeyMasked: active?.apiKeyMasked ?? null, activeApiKeyId: active?.id ?? null, apiKeys };
  };

  const changeSettings = async (userId: string, change: (state: { apiKeys: StoredApiKey[]; activeApiKeyId: string | null }) => void) => {
    for (let attempt = 0; attempt < 5; attempt++) {
      const previous = await readUserSettings(userId);
      const state = { apiKeys: savedKeys(previous), activeApiKeyId: activeKeyId(previous) };
      for (const key of state.apiKeys) {
        if (!key.apiKeyMasked) key.apiKeyMasked = maskApiKey(await resolveApiKey(userId, key.apiKeyEncrypted))!;
      }
      change(state);
      const active = state.apiKeys.find((key) => key.id === state.activeApiKeyId);
      const item: UserSettings & { updatedAt: string } = {
        userId, ...state, revision: (previous?.revision ?? 0) + 1, updatedAt: nowIso(),
        llmProvider: active?.llmProvider ?? previous?.llmProvider,
        model: active?.model ?? previous?.model,
      };
      try {
        await ddb.put({ TableName: USER_SETTINGS_TABLE, Item: item,
          ConditionExpression: previous?.revision !== undefined ? "#revision = :revision" : "attribute_not_exists(#revision)",
          ExpressionAttributeNames: { "#revision": "revision" },
          ...(previous?.revision !== undefined ? { ExpressionAttributeValues: { ":revision": previous.revision } } : {}),
        }).promise();
        apiKeyCache.delete(userId);
        return publicSettings(item);
      } catch (err) {
        if ((err as { code?: string }).code !== "ConditionalCheckFailedException") throw err;
      }
    }
    throw new AppError("SETTINGS_CONFLICT", "Settings changed in another window. Please try again.", 409);
  };
  const requireKey = (keys: StoredApiKey[], id: string | null | undefined) => {
    const key = keys.find((key) => key.id === id);
    if (!key) throw new AppError("API_KEY_NOT_FOUND", "API key not found", 404);
    return key;
  };
  const encryptedKey = async (apiKey: string) => {
    if (!apiKey || Buffer.byteLength(apiKey, "utf8") > 4096) throw new AppError("LLM_API_KEY_MISSING", "Enter a valid API key.", 400);
    return { apiKeyEncrypted: await encryptApiKey(apiKey), apiKeyMasked: maskApiKey(apiKey)! };
  };
  const validateProvider = (provider: LLMProvider) => {
    if (!ALLOWED_LLM_PROVIDERS.includes(provider)) throw new AppError("INVALID_PROVIDER", "Unsupported LLM provider", 400);
  };
  const validateModel = (model: string) => {
    if (!model || model.length > 200) throw new AppError("INVALID_MODEL", "model is required", 400);
  };
  const keyName = (name: string | undefined, provider: LLMProvider) => {
    const value = name?.trim() || provider;
    if (value.length > 80) throw new AppError("VALIDATION_ERROR", "Key name is too long", 400);
    return value;
  };

  const saveUserSettings = async (userId: string, input: { llmProvider: LLMProvider; model: string; apiKey: string }) => {
    validateProvider(input.llmProvider);
    validateModel(input.model);
    const replacement = input.apiKey ? await encryptedKey(input.apiKey) : null;
    const id = newId();
    return changeSettings(userId, (state) => {
      let key = state.apiKeys.find((item) => item.id === state.activeApiKeyId && item.llmProvider === input.llmProvider);
      if (!key) {
        if (!replacement) throw new AppError("LLM_API_KEY_MISSING", "Enter an API key for the selected provider.", 400);
        key = { id, name: input.llmProvider, llmProvider: input.llmProvider, model: input.model, ...replacement };
        state.apiKeys.push(key);
      } else if (replacement) Object.assign(key, replacement);
      key.model = input.model;
      state.activeApiKeyId = key.id;
    });
  };

  const deleteUserApiKey = async (userId: string, keyId?: string) => {
    return changeSettings(userId, (state) => {
      const id = keyId ?? state.activeApiKeyId;
      if (!id) return;
      requireKey(state.apiKeys, id);
      state.apiKeys = state.apiKeys.filter((key) => key.id !== id);
      if (state.activeApiKeyId === id) state.activeApiKeyId = null;
    });
  };


  const update = async (userId: string, body: SettingsInput) => {
    const text = (value: unknown) => typeof value === "string" ? value.trim() : "";
    switch (body.action) {
      case "addApiKey": {
        const provider = body.llmProvider as LLMProvider;
        validateProvider(provider);
        const secret = await encryptedKey(text(body.apiKey));
        const model = text(body.model) || DEFAULT_LLM_MODELS[provider];
        validateModel(model);
        const name = keyName(text(body.name), provider), id = newId();
        const result = await changeSettings(userId, (state) => {
          if (state.apiKeys.length >= 100) throw new AppError("VALIDATION_ERROR", "Up to 100 API keys can be saved", 400);
          state.apiKeys.push({ id, name, llmProvider: provider, model, ...secret });
          if (body.activate === true) state.activeApiKeyId = id;
        });
        return { ...result, addedKeyId: id };
      }
      case "updateApiKey": {
        const model = body.model === undefined ? undefined : text(body.model);
        if (model !== undefined) validateModel(model);
        const replacement = text(body.apiKey) ? await encryptedKey(text(body.apiKey)) : null;
        return changeSettings(userId, (state) => {
          const key = requireKey(state.apiKeys, text(body.keyId));
          if (body.name !== undefined) key.name = keyName(text(body.name), key.llmProvider);
          if (model !== undefined) key.model = model;
          if (replacement) Object.assign(key, replacement);
        });
      }
      case "selectApiKey": {
        const model = text(body.model);
        validateModel(model);
        return changeSettings(userId, (state) => {
          const key = requireKey(state.apiKeys, text(body.keyId));
          key.model = model;
          state.activeApiKeyId = key.id;
        });
      }
      case "revealApiKey": {
        const settings = await readUserSettings(userId);
        const key = body.keyId ? requireKey(savedKeys(settings), text(body.keyId)) : selectedKey(settings);
        if (!key) throw new AppError("LLM_API_KEY_MISSING", "LLM API key is not configured.", 400);
        return { apiKey: await resolveApiKey(userId, key.apiKeyEncrypted), llmProvider: key.llmProvider };
      }
      case "deleteApiKey": return deleteUserApiKey(userId, body.keyId);
      case undefined: {
        if (!body.llmProvider || !body.model) throw new AppError("VALIDATION_ERROR", "llmProvider and model are required", 400);
        return saveUserSettings(userId, { llmProvider: body.llmProvider, model: text(body.model), apiKey: text(body.apiKey) });
      }
      default: throw new AppError("VALIDATION_ERROR", "Unknown settings action", 400);
    }
  };

  const activeCredentials = async (userId: string) => {
    const key = selectedKey(await readUserSettings(userId));
    if (!key) throw new AppError("LLM_API_KEY_MISSING", "LLM API key is not configured.", 400);
    const model = !key.model || (key.llmProvider !== "openai" && key.model === "gpt-4o-mini")
      ? DEFAULT_LLM_MODELS[key.llmProvider] : key.model;
    return { apiKey: await resolveApiKey(userId, key.apiKeyEncrypted), provider: key.llmProvider, model };
  };
  return { read: async (userId: string) => publicSettings(await readUserSettings(userId)), update, activeCredentials };
}
