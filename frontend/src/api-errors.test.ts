import { describe, expect, it } from "vitest";
import { apiErrorMessage, parseApiError } from "./api-errors";

describe("provider error messages", () => {
  it("unwraps credit errors and gives the UI a translatable code", () => {
    const text = JSON.stringify({ error: { code: "LLM_REQUEST_FAILED", message: JSON.stringify({ error: { code: "credit_balance_exhausted", type: "insufficient_quota", message: "No credits" } }) } });
    const error = parseApiError(text, 502);
    expect(error.code).toBe("credit_balance_exhausted");
    expect(apiErrorMessage(error, key => key)).toBe("error.apiCredits");
    expect(error.message).toBe("No credits");
  });
  it("preserves ordinary errors and handles invalid JSON", () => {
    expect(parseApiError('{"error":{"code":"TOPIC_NOT_FOUND","message":"Topic not found"}}', 404).message).toBe("Topic not found");
    expect(apiErrorMessage(new Error("Network unavailable"), key => key)).toBe("Network unavailable");
    expect(parseApiError("", 503).message).toBe("HTTP 503");
  });
});
