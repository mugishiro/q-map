import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { api } from "./api";
import { ApiError } from "./api-errors";

vi.mock("./auth", () => ({ auth: { startLogin: vi.fn(), clearAuthArtifacts: vi.fn() } }));
vi.mock("./theme", () => ({ initTheme: vi.fn(), getStoredTheme: () => "light", getStoredGrid: () => true, setTheme: vi.fn(), setGridVisible: vi.fn() }));
vi.mock("./api", () => ({ api: {
  getToken: () => "test-token", getSettings: vi.fn(), saveSettings: vi.fn(), addApiKey: vi.fn(), selectApiKey: vi.fn(), listTopics: vi.fn(), listNodes: vi.fn(),
  postChat: vi.fn(), createTopic: vi.fn(), clearToken: vi.fn(),
} }));

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  Object.defineProperty(window, "innerWidth", { configurable: true, value: 1440 });
  Object.defineProperty(HTMLElement.prototype, "scrollTo", { configurable: true, value: vi.fn() });
  vi.mocked(api.getSettings).mockResolvedValue({ llmProvider: null, model: null, apiKeyMasked: null });
  vi.mocked(api.listTopics).mockResolvedValue({ items: [], nextCursor: null });
});

describe("first-use guidance", () => {
  it("keeps the parent branch highlighted when opening a saved question from the tree", async () => {
    vi.mocked(api.getSettings).mockResolvedValue({ llmProvider: "openai", model: "gpt-4o-mini", apiKeyMasked: "sk-****" });
    vi.mocked(api.listTopics).mockResolvedValue({ items: [{ id: "t1", name: "会話", createdAt: "2026-01-01", updatedAt: "2026-01-01" }], nextCursor: null });
    const root = { id: "n1", topicId: "t1", title: "親の質問", summary: "", label: "A1", parentId: null, type: "chat" as const, createdAt: "2026-01-01", updatedAt: "2026-01-01", messages: [{ role: "assistant" as const, content: "保存済みの返答", createdAt: "2026-01-01" }] };
    vi.mocked(api.listNodes).mockResolvedValue({ items: [root, { ...root, id: "n2", title: "別の質問", parentId: root.id }, { ...root, id: "later1", type: "later", title: "後で聞く質問", parentId: root.id, messages: [] }] });
    render(<App />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "後で聞く 1 件" }, { timeout: 4000 }));
    const dialog = screen.getByRole("dialog", { name: "後で聞く" });
    await user.click(within(dialog).getByRole("button", { name: "後で聞く質問" }));
    expect(screen.getByRole("button", { name: "親の質問" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByPlaceholderText("わからないことをAIに質問する")).toHaveValue("後で聞く質問");
    await user.click(screen.getByRole("button", { name: "別の質問" }));
    expect(screen.getByPlaceholderText("わからないことをAIに質問する")).toHaveValue("");
    expect(screen.queryByRole("dialog", { name: "後で聞く" })).not.toBeInTheDocument();
  });
  it("explains an empty API balance and keeps the unsent question", async () => {
    vi.mocked(api.getSettings).mockResolvedValue({ llmProvider: "openai", model: "gpt-4o-mini", apiKeyMasked: "sk-****" });
    vi.mocked(api.createTopic).mockResolvedValue({ id: "t-new", name: "質問", createdAt: "2026-01-01", updatedAt: "2026-01-01" });
    vi.mocked(api.postChat).mockRejectedValue(new ApiError("credit_balance_exhausted", "No credits"));
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText("最初の質問をどうぞ。");
    const input = screen.getByPlaceholderText("わからないことをAIに質問する");
    await user.type(input, "残しておきたい質問");
    await user.click(screen.getByRole("button", { name: "送信" }));
    expect(await screen.findByText(/APIの残高が不足しています/)).toBeInTheDocument();
    expect(input).toHaveValue("残しておきたい質問");
    expect(screen.queryByText("No credits")).not.toBeInTheDocument();
  });
  it("guides setup, blocks unconfigured sends, and keeps the draft after saving", async () => {
    const key = { id: "g", name: "Gemini 1", llmProvider: "gemini" as const, model: "gemini-3.5-flash-lite", apiKeyMasked: "AIza****" };
    vi.mocked(api.addApiKey).mockResolvedValue({ llmProvider: null, model: null, apiKeyMasked: null, activeApiKeyId: null, addedKeyId: "g", apiKeys: [key] });
    vi.mocked(api.selectApiKey).mockResolvedValue({ llmProvider: "gemini", model: key.model, apiKeyMasked: key.apiKeyMasked, activeApiKeyId: "g", apiKeys: [key] });
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByText("APIキーが必要です")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "設定" })).toHaveLength(1);
    const input = screen.getByPlaceholderText("わからないことをAIに質問する");
    await user.type(input, "最初の質問");
    expect(screen.getByRole("button", { name: "送信" })).toBeDisabled();
    fireEvent.keyDown(input, { key: "Enter", ctrlKey: true });
    expect(api.postChat).not.toHaveBeenCalled();
    expect(api.createTopic).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "APIキーを設定" }));
    const dialog = await screen.findByRole("dialog", { name: "API設定" });
    await user.click(await within(dialog).findByRole("button", { name: /キーを登録/ }));
    const service = within(dialog).getByRole("combobox", { name: "サービス" });
    await waitFor(() => expect(service).toBeEnabled());
    await user.selectOptions(service, "gemini");
    await user.type(within(dialog).getByPlaceholderText("AIza…"), "AIza-test");
    await user.click(within(dialog).getByRole("button", { name: "登録" }));
    const row = await within(dialog).findByRole("radio", { name: /Gemini 1/ });
    expect(row).not.toBeChecked();
    expect(screen.getByRole("button", { name: "送信" })).toBeDisabled();
    await user.click(row);
    await waitFor(() => expect(row).toBeChecked());
    await user.click(within(dialog).getByRole("button", { name: "閉じる" }));
    expect(await screen.findByText("最初の質問をどうぞ。")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(input).toHaveValue("最初の質問");
    expect(screen.getByRole("button", { name: "送信" })).toBeEnabled();
  });

  it("keeps saved conversations readable without a key", async () => {
    vi.mocked(api.listTopics).mockResolvedValue({ items: [{ id: "t1", name: "保存した会話", createdAt: "2026-01-01", updatedAt: "2026-01-01" }], nextCursor: null });
    vi.mocked(api.listNodes).mockResolvedValue({ items: [{ id: "n1", topicId: "t1", title: "以前の質問", summary: "", label: "A1", parentId: null, type: "chat", createdAt: "2026-01-01", updatedAt: "2026-01-01", messages: [{ role: "assistant", content: "保存済みの返答", createdAt: "2026-01-01" }] }] });
    render(<App />);
    expect(await screen.findByText("保存済みの返答")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "APIキーを設定" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "送信" })).toBeDisabled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("keeps settings at the bottom of the history drawer on mobile", async () => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 390 });
    render(<App />);
    await screen.findByText("APIキーが必要です");
    expect(screen.queryByRole("button", { name: "設定" })).not.toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "履歴" }));
    const drawer = screen.getByRole("dialog");
    const settings = within(drawer).getByRole("button", { name: "設定" });
    expect(settings.closest(".sidebar-bottom")).not.toBeNull();
    await user.click(settings);
    await user.click(within(drawer).getByRole("button", { name: /^API設定/ }));
    expect(await screen.findByRole("dialog", { name: "API設定" })).toBeInTheDocument();
    expect(screen.queryByText("履歴", { selector: ".mobile-drawer-title" })).not.toBeInTheDocument();
  });

  it("offers a retry when settings cannot be loaded", async () => {
    vi.mocked(api.getSettings).mockRejectedValueOnce(new Error("Unavailable"));
    render(<App />);
    expect(await screen.findByText("設定を読み込めませんでした。")).toBeInTheDocument();
    expect(screen.queryByText("APIキーが必要です")).not.toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "再試行" }));
    expect(await screen.findByText("APIキーが必要です")).toBeInTheDocument();
  });
});
