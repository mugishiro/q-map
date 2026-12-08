import type { Node, NodesResponse, PathResponse, Topic, TopicListResponse, UserSettings } from "./types";
import { parseApiError } from "./api-errors";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const token = localStorage.getItem("qmap_token");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !headers.has("content-type")) headers.set("content-type", "application/json");
  const response = await fetch(`${API_BASE}${path}`, { ...init, headers });
  const text = await response.text();
  if (!response.ok) throw parseApiError(text, response.status);
  return text ? JSON.parse(text) as T : undefined as T;
}

const post = <T>(path: string, body: unknown, init?: RequestInit) =>
  request<T>(path, { ...init, method: "POST", body: JSON.stringify(body) });
const settingsAction = <T = UserSettings>(action: string, fields: object = {}, init?: RequestInit) =>
  post<T>("/v1/me/settings", { action, ...fields }, { cache: "no-store", ...init });

const normalizeNode = (node: Node & { nodeId?: string }): Node => ({
  ...node, id: node.nodeId ?? node.id,
  type: node.type || (node.messages?.length ? "chat" : "later"),
});

export const api = {
  setToken(token: string) { localStorage.setItem("qmap_token", token); },
  clearToken() { localStorage.removeItem("qmap_token"); },
  getToken(): string | null { return localStorage.getItem("qmap_token"); },

  listTopics: () => request<TopicListResponse>("/v1/topics"),
  createTopic: (name: string) => post<Topic>("/v1/topics", { name }),
  updateTopic: (topicId: string, name: string) => request<Topic>(`/v1/topics/${encodeURIComponent(topicId)}`, {
    method: "PATCH", body: JSON.stringify({ name }),
  }),
  deleteTopic: (topicId: string) => request<void>(`/v1/topics/${encodeURIComponent(topicId)}`, { method: "DELETE" }),

  async listNodes(topicId: string, includeMessages = false): Promise<NodesResponse> {
    const data = await request<NodesResponse>(`/v1/topics/${encodeURIComponent(topicId)}/nodes?includeMessages=${includeMessages}`);
    return { ...data, items: data.items.map(normalizeNode) };
  },
  async getNodePath(nodeId: string): Promise<PathResponse> {
    const data = await request<PathResponse>(`/v1/nodes/${encodeURIComponent(nodeId)}/path`);
    return { ...data, path: data.path.map(normalizeNode) };
  },
  async postChat(params: { topicId: string; message: string; baseNodeId?: string; label?: string; nodeId?: string }) {
    const data = await post<{ node: Node }>("/v1/chat", params);
    return { node: normalizeNode(data.node) };
  },
  async createLaterNode(params: { topicId: string; parentId: string | null; summary: string; label?: string }) {
    return normalizeNode(await post<Node>("/v1/nodes", params));
  },
  deleteNode: (nodeId: string) => request<void>(`/v1/nodes/${encodeURIComponent(nodeId)}`, { method: "DELETE" }),

  getSettings: () => request<UserSettings>("/v1/me/settings", { cache: "no-store" }),
  saveSettings: (input: { llmProvider: string; model: string; apiKey: string }) => post<UserSettings>("/v1/me/settings", input),
  addApiKey: (input: { name: string; llmProvider: string; apiKey: string; model?: string; activate: boolean }) =>
    settingsAction<UserSettings & { addedKeyId: string }>("addApiKey", input),
  updateApiKey: (input: { keyId: string; name: string; apiKey?: string; model?: string }) => settingsAction("updateApiKey", input),
  selectApiKey: (keyId: string, model: string) => settingsAction("selectApiKey", { keyId, model }),
  deleteApiKey: (keyId?: string) => settingsAction("deleteApiKey", { keyId }),
  revealApiKey: (signal?: AbortSignal, keyId?: string) =>
    settingsAction<{ apiKey: string; llmProvider: NonNullable<UserSettings["llmProvider"]> }>("revealApiKey", { keyId }, { signal }),
};
