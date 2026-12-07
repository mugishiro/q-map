import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { auth } from "./auth";

beforeEach(() => {
  localStorage.clear();
  vi.stubEnv("VITE_COGNITO_DOMAIN", "qmap-test");
  vi.stubEnv("VITE_COGNITO_CLIENT_ID", "test-client");
  vi.stubEnv("VITE_COGNITO_REDIRECT_URI", "https://qmap.example.test/");
});

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("Cognito login callback", () => {
  it.each([
    [null, "returned-state"],
    ["stored-state", undefined],
    ["stored-state", "different-state"],
  ])("rejects missing or mismatched OAuth state", async (stored, returned) => {
    if (stored) localStorage.setItem("qmap_oauth_state", stored);
    localStorage.setItem("qmap_pkce_verifier", "secret-verifier");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(auth.exchangeCodeForToken("code", returned)).rejects.toThrow("state mismatch");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("exchanges a verified callback using PKCE and clears one-time values", async () => {
    localStorage.setItem("qmap_oauth_state", "expected-state");
    localStorage.setItem("qmap_pkce_verifier", "secret-verifier");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ access_token: "access-token", id_token: "id-token" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const tokens = await auth.exchangeCodeForToken("one-time-code", "expected-state");

    expect(tokens.accessToken).toBe("access-token");
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain("/oauth2/token");
    const body = new URLSearchParams(options.body);
    expect(body.get("code_verifier")).toBe("secret-verifier");
    expect(body.get("redirect_uri")).toBe("https://qmap.example.test/");
    expect(localStorage.getItem("qmap_oauth_state")).toBeNull();
    expect(localStorage.getItem("qmap_pkce_verifier")).toBeNull();
  });
});
