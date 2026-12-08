type Translate = (key: string) => string;

export class ApiError extends Error {
  constructor(public code: string, message: string) { super(message); }
}

export function parseApiError(text: string, status: number): ApiError {
  let problem: { code?: string | number; type?: string; status?: string; message?: string } = {};
  try {
    const body = JSON.parse(text);
    problem = body.error ?? body;
    // The backend may wrap the provider's JSON response in its own error message.
    if (typeof problem.message === "string") {
      try { problem = JSON.parse(problem.message).error ?? problem; } catch { /* Plain message. */ }
    }
  } catch { /* Non-JSON response. */ }
  const code = typeof problem.code === "string" ? problem.code : problem.status ?? problem.type ?? String(problem.code ?? "HTTP_ERROR");
  return new ApiError(code, problem.message || text || `HTTP ${status}`);
}

export function apiErrorMessage(error: unknown, t: Translate): string {
  const message = error instanceof Error ? error.message : String(error);
  const code = error instanceof ApiError ? error.code : parseApiError(message, 500).code;
  if (["credit_balance_exhausted", "insufficient_quota", "billing_hard_limit_reached", "402"].includes(code)) return t("error.apiCredits");
  if (["RESOURCE_EXHAUSTED", "rate_limit_exceeded", "rate_limit_error"].includes(code)) return t("error.apiLimit");
  if (["invalid_api_key", "authentication_error"].includes(code)) return t("error.apiKeyInvalid");
  if (code === "LLM_API_KEY_MISSING") return t("error.apiKeyMissing");
  if (code === "API_KEY_NOT_FOUND") return t("error.keyNotFound");
  if (code === "SETTINGS_CONFLICT") return t("error.settingsConflict");
  if (code === "model_not_found") return t("error.model");
  return message;
}
