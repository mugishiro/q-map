import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SettingsPanel from "./SettingsPanel";
import { api } from "../api";

vi.mock("../api", () => ({ api: { getSettings: vi.fn(), saveSettings: vi.fn() } }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(api.getSettings).mockResolvedValue({ llmProvider: null, model: null, apiKeyMasked: null });
  vi.mocked(api.saveSettings).mockResolvedValue({ llmProvider: "gemini", model: "gemini-3.5-flash-lite", apiKeyMasked: "AIza****" });
});

describe("API settings", () => {
  it("switches models, key formats and key links with the chosen service", async () => {
    render(<SettingsPanel embedded />);
    const user = userEvent.setup();
    const service = screen.getByRole("combobox", { name: "サービス" });
    await waitFor(() => expect(service).toBeEnabled());
    for (const [value, model, domain] of [
      ["openai", "gpt-4o-mini", "platform.openai.com"],
      ["anthropic", "claude-haiku-5-5", "platform.claude.com"],
      ["gemini", "gemini-3.5-flash-lite", "aistudio.google.com"],
      ["openrouter", "openai/gpt-4o-mini", "openrouter.ai"],
    ]) {
      await user.selectOptions(service, value);
      expect(screen.getByRole("textbox", { name: "モデル" })).toHaveValue(model);
      expect(screen.getByRole("link", { name: /APIキーを取得/ }).getAttribute("href")).toContain(domain);
    }
  });

  it("does not reuse a saved key when switching providers, and retains custom drafts on return", async () => {
    vi.mocked(api.getSettings).mockResolvedValue({ llmProvider: "openai", model: "my-custom-model", apiKeyMasked: "sk-****" });
    render(<SettingsPanel embedded />);
    const user = userEvent.setup();
    const service = screen.getByRole("combobox", { name: "サービス" });
    await waitFor(() => expect(service).toBeEnabled());
    expect(screen.getByRole("button", { name: "保存" })).toBeEnabled();
    await user.selectOptions(service, "gemini");
    expect(screen.getByRole("button", { name: "保存" })).toBeDisabled();
    const key = screen.getByPlaceholderText("AIza…");
    await user.type(key, "AIza-test-key");
    await user.selectOptions(service, "openai");
    expect(screen.getByRole("textbox", { name: "モデル" })).toHaveValue("my-custom-model");
    expect(screen.getByPlaceholderText("保存済みのキーを使う")).toHaveValue("");
    await user.selectOptions(service, "gemini");
    expect(screen.getByPlaceholderText("AIza…")).toHaveValue("AIza-test-key");
    await user.click(screen.getByRole("button", { name: "保存" }));
    await waitFor(() => expect(api.saveSettings).toHaveBeenCalledWith({ llmProvider: "gemini", model: "gemini-3.5-flash-lite", apiKey: "AIza-test-key" }));
  });

  it("repairs the old cross-provider default and can keep a key for the same provider", async () => {
    vi.mocked(api.getSettings).mockResolvedValue({ llmProvider: "gemini", model: "gpt-4o-mini", apiKeyMasked: "AIza****" });
    render(<SettingsPanel embedded />);
    const user = userEvent.setup();
    await waitFor(() => expect(screen.getByRole("button", { name: "保存" })).toBeEnabled());
    expect(screen.getByRole("textbox", { name: "モデル" })).toHaveValue("gemini-3.5-flash-lite");
    await user.click(screen.getByRole("button", { name: "保存" }));
    await waitFor(() => expect(api.saveSettings).toHaveBeenCalledWith({ llmProvider: "gemini", model: "gemini-3.5-flash-lite", apiKey: "" }));
  });

  it("does not overwrite settings when the saved settings could not be loaded", async () => {
    vi.mocked(api.getSettings).mockRejectedValue(new Error("Load failed"));
    render(<SettingsPanel embedded />);
    expect(await screen.findByText("Load failed")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "保存" })).toBeDisabled();
    expect(api.saveSettings).not.toHaveBeenCalled();
  });
});
