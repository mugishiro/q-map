import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SettingsPanel from "./SettingsPanel";
import { api } from "../api";
import type { SavedApiKey, UserSettings } from "../types";

vi.mock("../api", () => ({ api: { getSettings: vi.fn(), addApiKey: vi.fn(), selectApiKey: vi.fn(), updateApiKey: vi.fn(), deleteApiKey: vi.fn(), revealApiKey: vi.fn() } }));
const a: SavedApiKey = { id: "a", name: "個人用", llmProvider: "openai", model: "gpt-4o-mini", apiKeyMasked: "sk-a****01" };
const b: SavedApiKey = { ...a, id: "b", name: "仕事用", apiKeyMasked: "sk-b****02" };
const state = (keys: SavedApiKey[], active: string | null): UserSettings => {
  const key = keys.find((item) => item.id === active);
  return { apiKeys: keys, activeApiKeyId: active, llmProvider: key?.llmProvider ?? null, model: key?.model ?? null, apiKeyMasked: key?.apiKeyMasked ?? null };
};
beforeEach(() => { vi.resetAllMocks(); vi.mocked(api.getSettings).mockResolvedValue(state([a, b], "a")); });

describe("API settings navigation", () => {
  it("separates usage from key management and preserves unapplied choices between tabs", async () => {
    vi.mocked(api.selectApiKey).mockResolvedValue(state([a, { ...b, model: "custom-model" }], "b"));
    const onSaved = vi.fn();
    render(<SettingsPanel embedded onSaved={onSaved} />);
    const user = userEvent.setup();
    const select = await screen.findByRole("combobox", { name: "APIキー" });
    expect(screen.getByRole("button", { name: "適用" })).toBeDisabled();
    expect(screen.queryByRole("textbox", { name: "保存済みのAPIキー" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "キーを登録" })).not.toBeInTheDocument();
    await user.selectOptions(select, "b");
    const model = screen.getByRole("textbox", { name: "モデル" }); await user.clear(model); await user.type(model, "custom-model");
    await user.click(screen.getByRole("tab", { name: "キーの管理" }));
    expect(screen.queryByRole("textbox", { name: "モデル" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "適用" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "個人用の詳細" })).toBeInTheDocument();
    expect(api.selectApiKey).not.toHaveBeenCalled();
    await user.click(screen.getByRole("tab", { name: "使う設定" }));
    expect(select).toHaveValue("b"); expect(model).toHaveValue("custom-model");
    await user.click(screen.getByRole("button", { name: "適用" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
    expect(api.selectApiKey).toHaveBeenCalledWith("b", "custom-model");
  });

  it("registers a first key without activating it, then opens usage for explicit application", async () => {
    vi.mocked(api.getSettings).mockResolvedValue(state([], null));
    const key: SavedApiKey = { ...a, id: "g", name: "学習用", llmProvider: "gemini", model: "gemini-3.5-flash-lite", apiKeyMasked: "AIza****" };
    vi.mocked(api.addApiKey).mockResolvedValue({ ...state([key], null), addedKeyId: "g" });
    vi.mocked(api.selectApiKey).mockResolvedValue(state([key], "g"));
    const onSaved = vi.fn(), onChanged = vi.fn();
    render(<SettingsPanel embedded onSaved={onSaved} onChanged={onChanged} />);
    const user = userEvent.setup();
    const service = await screen.findByRole("combobox", { name: "サービス" });
    for (const [provider, domain] of [["openai", "platform.openai.com"], ["anthropic", "platform.claude.com"], ["gemini", "aistudio.google.com"], ["openrouter", "openrouter.ai"]]) {
      await user.selectOptions(service, provider);
      expect(screen.getByRole("link", { name: /APIキーを取得/ }).getAttribute("href")).toContain(domain);
    }
    await user.selectOptions(service, "gemini");
    await user.type(screen.getByRole("textbox", { name: "キーの名前" }), "学習用");
    await user.type(screen.getByPlaceholderText("AIza…"), "AIza-test");
    await user.click(screen.getByRole("button", { name: "登録" }));
    await waitFor(() => expect(screen.getByRole("tab", { name: "使う設定" })).toHaveAttribute("aria-selected", "true"));
    expect(api.addApiKey).toHaveBeenCalledWith({ name: "学習用", llmProvider: "gemini", apiKey: "AIza-test", activate: false });
    expect(onSaved).not.toHaveBeenCalled();
    expect(onChanged).toHaveBeenCalledWith(expect.objectContaining(state([key], null)));
    expect(screen.getByRole("textbox", { name: "モデル" })).toHaveValue(key.model);
    await user.click(screen.getByRole("button", { name: "適用" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
  });

  it("keeps reveal, editing and applying in separate views", async () => {
    vi.mocked(api.revealApiKey).mockResolvedValue({ llmProvider: "openai", apiKey: "sk-stored-b-02" });
    vi.mocked(api.updateApiKey).mockResolvedValue(state([a, { ...b, name: "予備", apiKeyMasked: "sk-n****03" }], "a"));
    render(<SettingsPanel embedded />);
    const user = userEvent.setup();
    await screen.findByRole("tab", { name: "キーの管理" });
    await user.click(screen.getByRole("tab", { name: "キーの管理" }));
    await user.click(screen.getByRole("button", { name: "仕事用の詳細" }));
    const saved = screen.getByRole("textbox", { name: "保存済みのAPIキー" });
    expect(saved).toHaveValue(b.apiKeyMasked);
    await user.click(screen.getByRole("button", { name: "保存済みのAPIキーを表示" }));
    await waitFor(() => expect(saved).toHaveValue("sk-stored-b-02"));
    expect(api.revealApiKey).toHaveBeenCalledWith(expect.any(AbortSignal), "b");
    await user.click(screen.getByRole("button", { name: "編集" }));
    expect(screen.queryByRole("textbox", { name: "保存済みのAPIキー" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "適用" })).not.toBeInTheDocument();
    const name = screen.getByRole("textbox", { name: "キーの名前" }); await user.clear(name); await user.type(name, "予備");
    await user.click(screen.getByRole("button", { name: "キーを差し替える" }));
    await user.type(screen.getByPlaceholderText("sk-…"), "sk-new-key-03");
    await user.click(screen.getByRole("button", { name: "変更を保存" }));
    await waitFor(() => expect(api.updateApiKey).toHaveBeenCalledWith({ keyId: "b", name: "予備", apiKey: "sk-new-key-03" }));
    expect(await screen.findByRole("textbox", { name: "保存済みのAPIキー" })).toHaveValue("sk-n****03");
    expect(api.selectApiKey).not.toHaveBeenCalled();
  });

  it("deletes keys individually without silently choosing another key", async () => {
    const c = { ...b, id: "c", name: "予備" };
    vi.mocked(api.getSettings).mockResolvedValue(state([a, b, c], "a"));
    vi.mocked(api.deleteApiKey).mockResolvedValueOnce(state([a, c], "a")).mockResolvedValueOnce(state([c], null));
    const onChanged = vi.fn(), onSaved = vi.fn();
    render(<SettingsPanel embedded onChanged={onChanged} onSaved={onSaved} />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("tab", { name: "キーの管理" }));
    await user.click(screen.getByRole("button", { name: "仕事用の詳細" }));
    await user.click(screen.getByRole("button", { name: "削除" }));
    expect(api.deleteApiKey).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "削除する" }));
    await waitFor(() => expect(onChanged).toHaveBeenLastCalledWith(state([a, c], "a")));
    expect(api.deleteApiKey).toHaveBeenLastCalledWith("b");
    await user.click(screen.getByRole("button", { name: "個人用の詳細" }));
    await user.click(screen.getByRole("button", { name: "削除" }));
    expect(screen.getByText(/使用中のキーです/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "削除する" }));
    await waitFor(() => expect(onChanged).toHaveBeenLastCalledWith(state([c], null)));
    await user.click(screen.getByRole("tab", { name: "使う設定" }));
    expect(screen.getByRole("button", { name: "適用" })).toBeEnabled();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("aborts a delayed reveal when leaving key management", async () => {
    let resolve!: (value: { apiKey: string; llmProvider: "openai" }) => void;
    vi.mocked(api.revealApiKey).mockImplementation(() => new Promise((done) => { resolve = done; }));
    render(<SettingsPanel embedded />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("tab", { name: "キーの管理" }));
    await user.click(screen.getByRole("button", { name: "個人用の詳細" }));
    await user.click(screen.getByRole("button", { name: "保存済みのAPIキーを表示" }));
    const signal = vi.mocked(api.revealApiKey).mock.calls[0][0]!;
    await user.click(screen.getByRole("tab", { name: "使う設定" }));
    expect(signal.aborted).toBe(true);
    await act(async () => { resolve({ apiKey: "sk-old-secret", llmProvider: "openai" }); });
    await user.click(screen.getByRole("tab", { name: "キーの管理" }));
    await user.click(screen.getByRole("button", { name: "個人用の詳細" }));
    expect(screen.getByRole("textbox", { name: "保存済みのAPIキー" })).toHaveValue(a.apiKeyMasked);
  });

  it("keeps legacy keys and offers retry after a load failure", async () => {
    vi.mocked(api.getSettings).mockResolvedValueOnce({ llmProvider: "openai", model: "gpt-4o-mini", apiKeyMasked: "sk-****" });
    const { unmount } = render(<SettingsPanel embedded />);
    expect(await screen.findByRole("combobox", { name: "APIキー" })).toHaveValue("legacy");
    unmount();
    vi.mocked(api.getSettings).mockRejectedValueOnce(new Error("Load failed"));
    render(<SettingsPanel embedded />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Load failed");
    expect(screen.queryByRole("button", { name: "キーを登録" })).not.toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "再試行" }));
    expect(await screen.findByRole("combobox", { name: "APIキー" })).toHaveValue("a");
  });
});
