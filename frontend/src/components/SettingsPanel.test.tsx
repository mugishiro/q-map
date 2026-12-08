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

describe("saved API key management", () => {
  it("adds and uses a first key, with service-specific fields and links", async () => {
    vi.mocked(api.getSettings).mockResolvedValue(state([], null));
    const gemini: SavedApiKey = { ...a, id: "g", name: "学習用", llmProvider: "gemini", model: "gemini-3.5-flash-lite", apiKeyMasked: "AIza****" };
    vi.mocked(api.addApiKey).mockResolvedValue({ ...state([gemini], "g"), addedKeyId: "g" });
    const onSaved = vi.fn(), onChanged = vi.fn();
    render(<SettingsPanel embedded onSaved={onSaved} onChanged={onChanged} />);
    const user = userEvent.setup();
    const service = await screen.findByRole("combobox", { name: "サービス" });
    expect(screen.getByRole("button", { name: "追加して使う" })).toBeDisabled();
    for (const [provider, domain] of [["openai", "platform.openai.com"], ["anthropic", "platform.claude.com"], ["gemini", "aistudio.google.com"], ["openrouter", "openrouter.ai"]]) {
      await user.selectOptions(service, provider);
      expect(screen.getByRole("link", { name: /APIキーを取得/ }).getAttribute("href")).toContain(domain);
    }
    await user.selectOptions(service, "gemini");
    await user.type(screen.getByRole("textbox", { name: "キーの名前" }), "学習用");
    await user.type(screen.getByPlaceholderText("AIza…"), "AIza-test");
    await user.click(screen.getByRole("button", { name: "追加して使う" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
    expect(api.addApiKey).toHaveBeenCalledWith({ name: "学習用", llmProvider: "gemini", apiKey: "AIza-test", activate: true });
    expect(onChanged).toHaveBeenCalledWith(expect.objectContaining(state([gemini], "g")));
    expect(screen.getByRole("textbox", { name: "モデル" })).toHaveValue(gemini.model);
  });

  it("keeps same-service, same-model keys separate and only switches after applying", async () => {
    vi.mocked(api.getSettings).mockResolvedValue(state([a], "a"));
    vi.mocked(api.addApiKey).mockResolvedValue({ ...state([a, b], "a"), addedKeyId: "b" });
    vi.mocked(api.selectApiKey).mockResolvedValue(state([a, { ...b, model: "custom-model" }], "b"));
    const onSaved = vi.fn();
    render(<SettingsPanel embedded onSaved={onSaved} />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "APIキーを追加" }));
    await user.type(screen.getByRole("textbox", { name: "キーの名前" }), "仕事用");
    await user.type(screen.getByPlaceholderText("sk-…"), "sk-second-key");
    await user.click(screen.getByRole("button", { name: "追加", exact: true }));
    await waitFor(() => expect(screen.getByRole("combobox", { name: "使うAPIキー" })).toHaveValue("b"));
    expect(api.addApiKey).toHaveBeenCalledWith({ name: "仕事用", llmProvider: "openai", apiKey: "sk-second-key", activate: false });
    expect(screen.getByText("使用中：個人用 / gpt-4o-mini")).toBeInTheDocument();
    expect(onSaved).not.toHaveBeenCalled();
    const model = screen.getByRole("textbox", { name: "モデル" });
    await user.clear(model); await user.type(model, "custom-model");
    await user.click(screen.getByRole("button", { name: "この設定を使う" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
    expect(api.selectApiKey).toHaveBeenCalledWith("b", "custom-model");
    expect(screen.getByText("使用中：仕事用 / custom-model")).toBeInTheDocument();
  });

  it("reveals only the selected key, hides it on selection changes, and preserves replacement input", async () => {
    vi.mocked(api.revealApiKey).mockResolvedValue({ llmProvider: "openai", apiKey: "sk-stored-b-02" });
    vi.mocked(api.updateApiKey).mockResolvedValue(state([a, { ...b, name: "予備", apiKeyMasked: "sk-n****03" }], "a"));
    render(<SettingsPanel embedded />);
    const user = userEvent.setup();
    const select = await screen.findByRole("combobox", { name: "使うAPIキー" });
    await user.selectOptions(select, "b");
    const saved = screen.getByRole("textbox", { name: "保存済みのAPIキー" });
    expect(saved).toHaveValue(b.apiKeyMasked);
    expect(api.revealApiKey).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "保存済みのAPIキーを表示" }));
    await waitFor(() => expect(saved).toHaveValue("sk-stored-b-02"));
    expect(api.revealApiKey).toHaveBeenCalledWith(expect.any(AbortSignal), "b");
    await user.selectOptions(select, "a"); expect(saved).toHaveValue(a.apiKeyMasked);
    await user.selectOptions(select, "b");
    await user.click(screen.getByRole("button", { name: "名前・キーを編集" }));
    const name = screen.getByRole("textbox", { name: "キーの名前" }); await user.clear(name); await user.type(name, "予備");
    await user.click(screen.getByRole("button", { name: "キーを変更" }));
    const replacement = screen.getByPlaceholderText("sk-…"); await user.type(replacement, "sk-new-key-03");
    await user.click(screen.getByRole("button", { name: "保存済みのAPIキーを表示" }));
    await waitFor(() => expect(saved).toHaveValue("sk-stored-b-02"));
    expect(replacement).toHaveValue("sk-new-key-03");
    await user.click(screen.getByRole("button", { name: "変更を保存" }));
    await waitFor(() => expect(api.updateApiKey).toHaveBeenCalledWith({ keyId: "b", name: "予備", apiKey: "sk-new-key-03" }));
    await waitFor(() => expect(saved).toHaveValue("sk-n****03"));
  });

  it("deletes an inactive key without disabling the active one, and requires choosing after active deletion", async () => {
    const c = { ...b, id: "c", name: "予備" };
    vi.mocked(api.getSettings).mockResolvedValue(state([a, b, c], "a"));
    vi.mocked(api.deleteApiKey).mockResolvedValueOnce(state([a, c], "a")).mockResolvedValueOnce(state([c], null));
    const onChanged = vi.fn(), onSaved = vi.fn();
    render(<SettingsPanel embedded onChanged={onChanged} onSaved={onSaved} />);
    const user = userEvent.setup();
    await user.selectOptions(await screen.findByRole("combobox", { name: "使うAPIキー" }), "b");
    await user.click(screen.getByRole("button", { name: "APIキーを削除" }));
    expect(api.deleteApiKey).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "削除する" }));
    await waitFor(() => expect(onChanged).toHaveBeenLastCalledWith(state([a, c], "a")));
    expect(api.deleteApiKey).toHaveBeenLastCalledWith("b");
    await user.click(screen.getByRole("button", { name: "APIキーを削除" }));
    expect(screen.getByText(/使用中のキーです/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "削除する" }));
    await waitFor(() => expect(onChanged).toHaveBeenLastCalledWith(state([c], null)));
    expect(screen.getByText("使うキーを選んでください。")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "この設定を使う" })).toBeEnabled();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("aborts a late reveal when changing the chosen key", async () => {
    let resolve!: (value: { apiKey: string; llmProvider: "openai" }) => void;
    vi.mocked(api.revealApiKey).mockImplementation(() => new Promise((done) => { resolve = done; }));
    render(<SettingsPanel embedded />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "保存済みのAPIキーを表示" }));
    const signal = vi.mocked(api.revealApiKey).mock.calls[0][0]!;
    await user.selectOptions(screen.getByRole("combobox", { name: "使うAPIキー" }), "b");
    expect(signal.aborted).toBe(true);
    await act(async () => { resolve({ apiKey: "sk-old-secret", llmProvider: "openai" }); });
    expect(screen.getByRole("textbox", { name: "保存済みのAPIキー" })).toHaveValue(b.apiKeyMasked);
  });

  it("keeps a legacy key available and does not offer writes after a load failure", async () => {
    vi.mocked(api.getSettings).mockResolvedValueOnce({ llmProvider: "openai", model: "gpt-4o-mini", apiKeyMasked: "sk-****" });
    const { unmount } = render(<SettingsPanel embedded />);
    expect(await screen.findByRole("combobox", { name: "使うAPIキー" })).toHaveValue("legacy");
    unmount();
    vi.mocked(api.getSettings).mockRejectedValue(new Error("Load failed"));
    render(<SettingsPanel embedded />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Load failed");
    expect(screen.queryByRole("button", { name: "APIキーを追加" })).not.toBeInTheDocument();
  });
});
