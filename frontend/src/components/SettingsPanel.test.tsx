import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SettingsPanel from "./SettingsPanel";
import { api } from "../api";

vi.mock("../api", () => ({ api: { getSettings: vi.fn(), saveSettings: vi.fn(), deleteApiKey: vi.fn(), revealApiKey: vi.fn() } }));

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
    expect(screen.getByRole("textbox", { name: "保存済みのAPIキー" })).toHaveValue("sk-****");
    expect(screen.queryByPlaceholderText("sk-…")).not.toBeInTheDocument();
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

  it("requires confirmation to delete a saved key and then requires a new key to save", async () => {
    vi.mocked(api.getSettings).mockResolvedValue({ llmProvider: "openai", model: "custom-model", apiKeyMasked: "sk-****" });
    vi.mocked(api.deleteApiKey).mockResolvedValue({ llmProvider: "openai", model: "custom-model", apiKeyMasked: null });
    const onKeyDeleted = vi.fn();
    render(<SettingsPanel embedded onKeyDeleted={onKeyDeleted} />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "APIキーを削除" }));
    expect(api.deleteApiKey).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "キャンセル" }));
    expect(api.deleteApiKey).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "APIキーを削除" }));
    await user.click(screen.getByRole("button", { name: "削除する" }));
    await waitFor(() => expect(onKeyDeleted).toHaveBeenCalledOnce());
    expect(screen.getByRole("status")).toHaveTextContent("APIキーを削除しました");
    expect(screen.getByRole("textbox", { name: "モデル" })).toHaveValue("custom-model");
    expect(screen.getByRole("button", { name: "保存" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "APIキーを削除" })).not.toBeInTheDocument();
    expect(screen.getByPlaceholderText("sk-…")).toHaveValue("");
  });

  it("keeps the saved state when deleting the key fails", async () => {
    vi.mocked(api.getSettings).mockResolvedValue({ llmProvider: "openai", model: "gpt-4o-mini", apiKeyMasked: "sk-****" });
    vi.mocked(api.deleteApiKey).mockRejectedValue(new Error("Delete failed"));
    const onKeyDeleted = vi.fn();
    render(<SettingsPanel embedded onKeyDeleted={onKeyDeleted} />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "APIキーを削除" }));
    await user.click(screen.getByRole("button", { name: "削除する" }));
    expect(await screen.findByText("Delete failed")).toBeInTheDocument();
    expect(onKeyDeleted).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "保存" })).toBeEnabled();
  });

  it("reveals the stored key only on request, hides it, and keeps it separate from replacement input", async () => {
    vi.mocked(api.getSettings).mockResolvedValue({ llmProvider: "openai", model: "gpt-4o-mini", apiKeyMasked: "sk-****01" });
    vi.mocked(api.revealApiKey).mockResolvedValue({ llmProvider: "openai", apiKey: "sk-stored-test-01" });
    vi.mocked(api.saveSettings).mockResolvedValue({ llmProvider: "openai", model: "gpt-4o-mini", apiKeyMasked: "sk-n****02" });
    render(<SettingsPanel embedded />);
    const user = userEvent.setup();
    const saved = await screen.findByRole("textbox", { name: "保存済みのAPIキー" });
    expect(saved).toHaveAttribute("readonly");
    expect(saved).toHaveValue("sk-****01");
    expect(api.revealApiKey).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "保存済みのAPIキーを表示" }));
    await waitFor(() => expect(saved).toHaveValue("sk-stored-test-01"));
    await user.click(screen.getByRole("button", { name: "保存済みのAPIキーを隠す" }));
    expect(saved).toHaveValue("sk-****01");
    await user.click(screen.getByRole("button", { name: "キーを変更" }));
    expect(screen.getByRole("button", { name: "保存" })).toBeDisabled();
    await user.type(screen.getByPlaceholderText("sk-…"), "sk-new-test-02");
    await user.click(screen.getByRole("button", { name: "保存済みのAPIキーを表示" }));
    await waitFor(() => expect(saved).toHaveValue("sk-stored-test-01"));
    expect(screen.getByPlaceholderText("sk-…")).toHaveValue("sk-new-test-02");
    await user.click(screen.getByRole("button", { name: "保存" }));
    await waitFor(() => expect(api.saveSettings).toHaveBeenCalledWith({ llmProvider: "openai", model: "gpt-4o-mini", apiKey: "sk-new-test-02" }));
    expect(saved).toHaveValue("sk-n****02");
    expect(screen.queryByPlaceholderText("sk-…")).not.toBeInTheDocument();
  });

  it("discards a delayed reveal when switching providers and can cancel a key replacement", async () => {
    vi.mocked(api.getSettings).mockResolvedValue({ llmProvider: "openai", model: "custom-model", apiKeyMasked: "sk-****01" });
    let resolveReveal!: (value: { llmProvider: "openai"; apiKey: string }) => void;
    vi.mocked(api.revealApiKey).mockImplementation(() => new Promise((resolve) => { resolveReveal = resolve; }));
    render(<SettingsPanel embedded />);
    const user = userEvent.setup();
    const saved = await screen.findByRole("textbox", { name: "保存済みのAPIキー" });
    await user.click(screen.getByRole("button", { name: "保存済みのAPIキーを表示" }));
    const signal = vi.mocked(api.revealApiKey).mock.calls[0][0]!;
    await user.selectOptions(screen.getByRole("combobox", { name: "サービス" }), "gemini");
    expect(signal.aborted).toBe(true);
    await act(async () => { resolveReveal({ llmProvider: "openai", apiKey: "sk-stored-test-01" }); });
    expect(saved).toHaveValue("sk-****01");
    expect(screen.getByText("保存すると、登録中のOpenAIの設定を置き換えます。")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "キーを変更" }));
    expect(screen.getByRole("combobox", { name: "サービス" })).toHaveValue("openai");
    await user.type(screen.getByPlaceholderText("sk-…"), "sk-unsaved");
    await user.click(screen.getByRole("button", { name: "変更をやめる" }));
    expect(screen.queryByPlaceholderText("sk-…")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "保存" }));
    expect(api.saveSettings).toHaveBeenCalledWith({ llmProvider: "openai", model: "custom-model", apiKey: "" });
  });

  it("shows a reveal error without replacing the mask or changing the saved configuration", async () => {
    vi.mocked(api.getSettings).mockResolvedValue({ llmProvider: "openai", model: "gpt-4o-mini", apiKeyMasked: "sk-****01" });
    vi.mocked(api.revealApiKey).mockRejectedValue(new Error("Reveal failed"));
    render(<SettingsPanel embedded />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "保存済みのAPIキーを表示" }));
    expect(await screen.findByText("Reveal failed")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "保存済みのAPIキー" })).toHaveValue("sk-****01");
    expect(screen.getByRole("button", { name: "保存" })).toBeEnabled();
    expect(api.saveSettings).not.toHaveBeenCalled();
  });
});
