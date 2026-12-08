import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./api";
import { ApiError } from "./api-errors";
const base = import.meta.env.VITE_API_BASE_URL || "/api";

beforeEach(() => { localStorage.clear(); vi.stubGlobal("fetch", vi.fn()); });
afterEach(() => { vi.unstubAllGlobals(); });
const reply = (body: unknown, status = 200) => ({ ok: status < 400, status, text: async () => status === 204 ? "" : JSON.stringify(body) }) as Response;

describe("API transport", () => {
  it("sends authenticated JSON settings actions without caching secrets", async () => {
    api.setToken("test-token");
    vi.mocked(fetch).mockResolvedValue(reply({ apiKey: "fake-key", llmProvider: "openai" }));
    const signal = new AbortController().signal;
    await api.revealApiKey(signal, "key#one");
    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe(`${base}/v1/me/settings`);
    expect(init?.headers).toBeInstanceOf(Headers);
    expect((init?.headers as Headers).get("Authorization")).toBe("Bearer test-token");
    expect((init?.headers as Headers).get("content-type")).toBe("application/json");
    expect(JSON.parse(init?.body as string)).toEqual({ action: "revealApiKey", keyId: "key#one" });
    expect(init).toMatchObject({ method: "POST", cache: "no-store", signal });
  });
  it("encodes identifiers for deletion and accepts empty successful responses", async () => {
    vi.mocked(fetch).mockResolvedValue(reply(null, 204));
    await expect(api.deleteTopic("topic#one")).resolves.toBeUndefined();
    expect(vi.mocked(fetch).mock.calls[0][0]).toBe(`${base}/v1/topics/topic%23one`);
    expect((vi.mocked(fetch).mock.calls[0][1]?.headers as Headers).has("Authorization")).toBe(false);
  });
  it("normalizes old node responses and preserves structured API errors", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(reply({ items: [{ nodeId: "node#one", messages: [{ role: "assistant", content: "Reply" }] }] }));
    expect((await api.listNodes("topic#one", true)).items[0]).toMatchObject({ id: "node#one", type: "chat" });
    vi.mocked(fetch).mockResolvedValueOnce(reply({ error: { code: "LLM_API_KEY_MISSING", message: "Set a key" } }, 400));
    await expect(api.getSettings()).rejects.toEqual(new ApiError("LLM_API_KEY_MISSING", "Set a key"));
  });
});
