import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// In-memory tables shared across mocked DocumentClient instances
const tables = (globalThis.__ddbTables = {
  TOPICS: [],
  NODES: [],
  USER_SETTINGS: [],
});

const now = () => new Date().toISOString();

vi.mock("aws-sdk", () => {
  class MockDocumentClient {
    query(params) {
      return {
        promise: async () => {
          if (params.TableName === process.env.TOPICS_TABLE_NAME) {
            const userId = params.ExpressionAttributeValues?.[":u"];
            const items = userId
              ? tables.TOPICS.filter((t) => t.userId === userId)
              : [...tables.TOPICS];
            return { Items: items };
          }
          if (params.TableName === process.env.NODES_TABLE_NAME) {
            const topicId = params.ExpressionAttributeValues?.[":t"];
            const parentId = params.ExpressionAttributeValues?.[":p"];
            let items = [...tables.NODES];
            if (topicId) items = items.filter((n) => n.topicId === topicId);
            if (parentId !== undefined) items = items.filter((n) => n.parentId === parentId);
            const userId = params.ExpressionAttributeValues?.[":u"];
            const nodeId = params.ExpressionAttributeValues?.[":n"];
            if (userId) items = items.filter((n) => n.userId === userId);
            if (nodeId) items = items.filter((n) => n.nodeId === nodeId);
            return { Items: items };
          }
          return { Items: [] };
        },
      };
    }
    get(params) {
      return {
        promise: async () => {
          if (params.TableName === process.env.TOPICS_TABLE_NAME) {
            const item = tables.TOPICS.find(
              (t) => t.userId === params.Key.userId && t.topicId === params.Key.topicId
            );
            return { Item: item };
          }
          if (params.TableName === process.env.NODES_TABLE_NAME) {
            const item = tables.NODES.find(
              (n) => n.topicId === params.Key.topicId && n.nodeId === params.Key.nodeId
            );
            return { Item: item };
          }
          if (params.TableName === process.env.USER_SETTINGS_TABLE_NAME) {
            const item = tables.USER_SETTINGS.find((u) => u.userId === params.Key.userId);
            return { Item: item };
          }
          return { Item: undefined };
        },
      };
    }
    put(params) {
      return {
        promise: async () => {
          if (params.TableName === process.env.TOPICS_TABLE_NAME) {
            const idx = tables.TOPICS.findIndex(
              (t) => t.userId === params.Item.userId && t.topicId === params.Item.topicId
            );
            if (idx >= 0) tables.TOPICS[idx] = params.Item;
            else tables.TOPICS.push(params.Item);
          }
          if (params.TableName === process.env.NODES_TABLE_NAME) {
            const idx = tables.NODES.findIndex(
              (n) => n.topicId === params.Item.topicId && n.nodeId === params.Item.nodeId
            );
            if (idx >= 0) tables.NODES[idx] = params.Item;
            else tables.NODES.push(params.Item);
          }
          if (params.TableName === process.env.USER_SETTINGS_TABLE_NAME) {
            const idx = tables.USER_SETTINGS.findIndex((u) => u.userId === params.Item.userId);
            const previous = tables.USER_SETTINGS[idx];
            if (params.ConditionExpression && (params.ExpressionAttributeValues?.[":revision"] !== undefined
              ? previous?.revision !== params.ExpressionAttributeValues[":revision"] : previous?.revision !== undefined)) {
              throw Object.assign(new Error("Concurrent settings change"), { code: "ConditionalCheckFailedException" });
            }
            if (idx >= 0) tables.USER_SETTINGS[idx] = params.Item;
            else tables.USER_SETTINGS.push(params.Item);
          }
          return {};
        },
      };
    }
    delete(params) {
      return {
        promise: async () => {
          if (params.TableName === process.env.TOPICS_TABLE_NAME) {
            const idx = tables.TOPICS.findIndex(
              (t) => t.userId === params.Key.userId && t.topicId === params.Key.topicId
            );
            if (idx >= 0) tables.TOPICS.splice(idx, 1);
          }
          if (params.TableName === process.env.NODES_TABLE_NAME) {
            const idx = tables.NODES.findIndex(
              (n) => n.topicId === params.Key.topicId && n.nodeId === params.Key.nodeId
            );
            if (idx >= 0) tables.NODES.splice(idx, 1);
          }
          return {};
        },
      };
    }
    batchWrite(params) {
      return {
        promise: async () => {
          const requests = params.RequestItems?.[process.env.NODES_TABLE_NAME] ?? [];
          requests.forEach((req) => {
            if (req.DeleteRequest) {
              const { topicId, nodeId } = req.DeleteRequest.Key;
              const idx = tables.NODES.findIndex((n) => n.topicId === topicId && n.nodeId === nodeId);
              if (idx >= 0) tables.NODES.splice(idx, 1);
            }
          });
          return {};
        },
      };
    }
    update(params) {
      return {
        promise: async () => {
          if (params.TableName === process.env.USER_SETTINGS_TABLE_NAME) {
            let item = tables.USER_SETTINGS.find((u) => u.userId === params.Key.userId);
            if (!item) { item = { userId: params.Key.userId }; tables.USER_SETTINGS.push(item); }
            if (params.UpdateExpression.includes("REMOVE apiKeyEncrypted")) delete item.apiKeyEncrypted;
            item.updatedAt = params.ExpressionAttributeValues[":now"];
            return { Attributes: { ...item } };
          }
          if (params.TableName === process.env.NODES_TABLE_NAME) {
            const idx = tables.NODES.findIndex(
              (n) => n.topicId === params.Key.topicId && n.nodeId === params.Key.nodeId
            );
            if (idx >= 0) {
              const item = tables.NODES[idx];
              const values = params.ExpressionAttributeValues || {};
              if (values[":title"] !== undefined) item.title = values[":title"];
              if (values[":summary"] !== undefined) item.summary = values[":summary"];
              if (values[":type"] !== undefined) item.type = values[":type"];
              if (values[":messages"] !== undefined) item.messages = values[":messages"];
              if (values[":updatedAt"] !== undefined) item.updatedAt = values[":updatedAt"];
              tables.NODES[idx] = item;
            }
          }
          return {};
        },
      };
    }
  }

  class MockKMS {
    encrypt(params) {
      return {
        promise: async () => ({
          CiphertextBlob: Buffer.from(params.Plaintext),
        }),
      };
    }
    decrypt(params) {
      return {
        promise: async () => ({
          Plaintext: Buffer.from(params.CiphertextBlob),
        }),
      };
    }
  }

  return {
    default: {
      DynamoDB: { DocumentClient: MockDocumentClient },
      KMS: MockKMS,
    },
  };
});

let handler;

const buildEvent = ({ method, path, body, query, userId = "user-1" }) => ({
  version: "2.0",
  rawPath: path,
  requestContext: {
    http: { method },
    authorizer: { jwt: { claims: { sub: userId } } },
  },
  queryStringParameters: query,
  body: body ? JSON.stringify(body) : undefined,
});

beforeAll(async () => {
  process.env.TOPICS_TABLE_NAME = "Topics";
  process.env.NODES_TABLE_NAME = "Nodes";
  process.env.USER_SETTINGS_TABLE_NAME = "UserSettings";
  process.env.NODES_GSI1_NAME = "NodesByParent";
  process.env.NODES_GSI2_NAME = ""; // disable GSI2 path in findNode for simplicity
  process.env.KMS_KEY_ARN = "kms-key";
  global.fetch = vi.fn(async () => ({
    ok: true,
    json: async () => ({ choices: [{ message: { content: "assistant" } }] }),
    text: async () => "",
  }));
  handler = (await import("../src/index.ts")).handler;
});

beforeEach(() => {
  tables.TOPICS.length = 0;
  tables.NODES.length = 0;
  tables.USER_SETTINGS.length = 0;
});

describe("route validations", () => {
  it("rejects later node creation when parent belongs to another topic", async () => {
    const topicA = { userId: "user-1", topicId: "topic#a", name: "A", createdAt: now(), updatedAt: now() };
    const topicB = { userId: "user-1", topicId: "topic#b", name: "B", createdAt: now(), updatedAt: now() };
    const foreignParent = {
      topicId: topicB.topicId,
      nodeId: "node#x",
      userId: "user-1",
      title: "foreign",
      summary: "foreign",
      createdAt: now(),
      updatedAt: now(),
    };
    tables.TOPICS.push(topicA, topicB);
    tables.NODES.push(foreignParent);

    const res = await handler(
      buildEvent({
        method: "POST",
        path: "/v1/nodes",
        body: { topicId: topicA.topicId, parentId: foreignParent.nodeId, summary: "later" },
      })
    );

    expect(res.statusCode).toBe(404);
    const payload = JSON.parse(res.body);
    expect(payload.error.code).toBe("PARENT_NOT_FOUND");
  });

  it("rejects later node creation under another later node", async () => {
    const topic = { userId: "user-1", topicId: "topic#a", name: "A", createdAt: now(), updatedAt: now() };
    const laterParent = {
      topicId: topic.topicId,
      nodeId: "node#parent",
      userId: "user-1",
      title: "later parent",
      summary: "later parent",
      type: "later",
      messages: [],
      createdAt: now(),
      updatedAt: now(),
    };
    tables.TOPICS.push(topic);
    tables.NODES.push(laterParent);

    const res = await handler(
      buildEvent({
        method: "POST",
        path: "/v1/nodes",
        body: { topicId: topic.topicId, parentId: laterParent.nodeId, summary: "child later" },
      })
    );

    expect(res.statusCode).toBe(400);
    const payload = JSON.parse(res.body);
    expect(payload.error.code).toBe("PARENT_NOT_ALLOWED");
  });

  it("rejects chat creation when baseNode belongs to another topic", async () => {
    const topicA = { userId: "user-1", topicId: "topic#a", name: "A", createdAt: now(), updatedAt: now() };
    const topicB = { userId: "user-1", topicId: "topic#b", name: "B", createdAt: now(), updatedAt: now() };
    const foreignBase = {
      topicId: topicB.topicId,
      nodeId: "node#base",
      userId: "user-1",
      title: "base",
      summary: "base",
      type: "chat",
      messages: [],
      createdAt: now(),
      updatedAt: now(),
    };
    tables.TOPICS.push(topicA, topicB);
    tables.NODES.push(foreignBase);
    tables.USER_SETTINGS.push({
      userId: "user-1",
      apiKeyEncrypted: Buffer.from("sk-test").toString("base64"),
      llmProvider: "openai",
      model: "gpt-4o-mini",
      updatedAt: now(),
    });

    const res = await handler(
      buildEvent({
        method: "POST",
        path: "/v1/chat",
        body: { topicId: topicA.topicId, baseNodeId: foreignBase.nodeId, message: "hello" },
      })
    );

    expect(res.statusCode).toBe(400);
    const payload = JSON.parse(res.body);
    expect(payload.error.code).toBe("BASE_NODE_TOPIC_MISMATCH");
  });

  it("creates chat node successfully within same topic", async () => {
    const topic = { userId: "user-1", topicId: "topic#a", name: "A", createdAt: now(), updatedAt: now() };
    tables.TOPICS.push(topic);
    tables.USER_SETTINGS.push({
      userId: "user-1",
      apiKeyEncrypted: Buffer.from("sk-test").toString("base64"),
      llmProvider: "openai",
      model: "gpt-4o-mini",
      updatedAt: now(),
    });

    const res = await handler(
      buildEvent({
        method: "POST",
        path: "/v1/chat",
        body: { topicId: topic.topicId, message: "question" },
      })
    );

    expect(res.statusCode).toBe(200);
    const payload = JSON.parse(res.body);
    expect(payload.node).toBeTruthy();
    expect(payload.node.topicId).toBe(topic.topicId);
    expect(payload.node.messages?.length).toBe(2);
  });

  it("deletes later node for owner", async () => {
    const topic = { userId: "user-1", topicId: "topic#a", name: "A", createdAt: now(), updatedAt: now() };
    const laterNode = {
      topicId: topic.topicId,
      nodeId: "node#later",
      userId: "user-1",
      title: "later",
      summary: "later",
      type: "later",
      messages: [],
      createdAt: now(),
      updatedAt: now(),
    };
    tables.TOPICS.push(topic);
    tables.NODES.push(laterNode);

    const res = await handler(buildEvent({ method: "DELETE", path: `/v1/nodes/${laterNode.nodeId}` }));
    expect(res.statusCode).toBe(204);
    expect(tables.NODES.find((n) => n.nodeId === laterNode.nodeId)).toBeUndefined();
  });

  it("rejects deleting non-later node", async () => {
    const topic = { userId: "user-1", topicId: "topic#a", name: "A", createdAt: now(), updatedAt: now() };
    const chatNode = {
      topicId: topic.topicId,
      nodeId: "node#chat",
      userId: "user-1",
      title: "chat",
      summary: "chat",
      type: "chat",
      messages: [],
      createdAt: now(),
      updatedAt: now(),
    };
    tables.TOPICS.push(topic);
    tables.NODES.push(chatNode);

    const res = await handler(buildEvent({ method: "DELETE", path: `/v1/nodes/${chatNode.nodeId}` }));
    expect(res.statusCode).toBe(400);
    const payload = JSON.parse(res.body);
    expect(payload.error.code).toBe("DELETE_NOT_ALLOWED");
  });
});

describe("provider settings", () => {
  it("reveals only the authenticated user's saved key on explicit request and prevents caching", async () => {
    const userId = "reveal-key-user";
    const settings = (method, body, id = userId) => handler(buildEvent({ method, path: "/v1/me/settings", userId: id, body }));
    const save = await settings("POST", { llmProvider: "openai", model: "custom-model", apiKey: "sk-own-test-01" });
    await settings("POST", { llmProvider: "gemini", model: "other-model", apiKey: "AIza-other-test-02" }, "other-reveal-user");
    const before = JSON.stringify(tables.USER_SETTINGS);
    expect(save.body).not.toContain("sk-own-test-01");
    expect((await settings("GET")).body).not.toContain("sk-own-test-01");
    expect((await settings("POST", { action: "revealApiKey" }, null)).statusCode).toBe(401);
    const reveal = await settings("POST", { action: "revealApiKey", userId: "other-reveal-user" });
    expect(reveal.statusCode).toBe(200);
    expect(JSON.parse(reveal.body)).toEqual({ llmProvider: "openai", apiKey: "sk-own-test-01" });
    expect(reveal.headers["cache-control"]).toBe("no-store");
    expect(reveal.body).not.toContain("AIza-other-test-02");
    expect(JSON.stringify(tables.USER_SETTINGS)).toBe(before);
    await settings("POST", { action: "deleteApiKey" });
    const deleted = await settings("POST", { action: "revealApiKey" });
    expect(deleted.statusCode).toBe(400);
    expect(JSON.parse(deleted.body).error.code).toBe("LLM_API_KEY_MISSING");
    expect(deleted.body).not.toContain("sk-own-test-01");
  });

  it("deletes only the authenticated user's key, blocks chat immediately and preserves history", async () => {
    const userId = "delete-key-user";
    const topicId = "topic#keep-history";
    const settings = (method, body, id = userId) => handler(buildEvent({ method, path: "/v1/me/settings", userId: id, body }));
    await settings("POST", { llmProvider: "openai", model: "custom-model", apiKey: "sk-delete-test" });
    await settings("POST", { llmProvider: "gemini", model: "custom-other-model", apiKey: "AIza-keep-test" }, "other-key-user");
    tables.TOPICS.push({ userId, topicId, name: "Kept topic", createdAt: now(), updatedAt: now() });
    tables.NODES.push({ userId, topicId, nodeId: "node#kept", title: "Kept conversation", messages: [{ role: "user", content: "Kept question", createdAt: now() }], createdAt: now(), updatedAt: now() });
    const topics = JSON.stringify(tables.TOPICS), nodes = JSON.stringify(tables.NODES);
    const otherSettings = { ...tables.USER_SETTINGS[1] };
    const unauthenticated = await settings("POST", { action: "deleteApiKey" }, null);
    expect(unauthenticated.statusCode).toBe(401);
    expect(tables.USER_SETTINGS[0].apiKeys[0].apiKeyEncrypted).toBeTruthy();
    const removed = await settings("POST", { action: "deleteApiKey", userId: "other-key-user" });
    expect(removed.statusCode).toBe(200);
    expect(JSON.parse(removed.body)).toMatchObject({ llmProvider: "openai", model: "custom-model", apiKeyMasked: null, activeApiKeyId: null, apiKeys: [] });
    expect(tables.USER_SETTINGS[0].apiKeyEncrypted).toBeUndefined();
    expect(tables.USER_SETTINGS[1]).toEqual(otherSettings);
    expect(JSON.parse((await settings("GET")).body).apiKeyMasked).toBeNull();
    const fetches = global.fetch.mock.calls.length;
    const chat = await handler(buildEvent({ method: "POST", path: "/v1/chat", userId, body: { topicId, baseNodeId: "node#kept", message: "Blocked question" } }));
    expect(JSON.parse(chat.body).error.code).toBe("LLM_API_KEY_MISSING");
    expect(global.fetch.mock.calls.length).toBe(fetches);
    expect(JSON.stringify(tables.TOPICS)).toBe(topics);
    expect(JSON.stringify(tables.NODES)).toBe(nodes);
    expect((await settings("POST", { action: "deleteApiKey" })).statusCode).toBe(200);
    const restored = await settings("POST", { llmProvider: "openai", model: "custom-model", apiKey: "sk-readded-test" });
    expect(restored.statusCode).toBe(200);
    expect(JSON.parse((await settings("GET")).body).apiKeyMasked).toBe("sk-r****st");
    expect(JSON.stringify(tables.NODES)).toBe(nodes);
  });

  it("uses changed model and key for the next question and sends only the selected branch history", async () => {
    const userId = "branch-settings-user", topicId = "topic#branch-settings";
    tables.TOPICS.push({ userId, topicId, name: "Branches", createdAt: now(), updatedAt: now() });
    const makeNode = (id, parentId, question) => ({ userId, topicId, nodeId: id, parentId, title: question, createdAt: now(), updatedAt: now(), messages: [
      { role: "user", content: question, createdAt: now() }, { role: "assistant", content: `Answer to ${question}`, createdAt: now() },
    ] });
    const root = makeNode("node#root", undefined, "Shared context");
    const selected = makeNode("node#selected", root.nodeId, "Selected branch");
    const sibling = makeNode("node#sibling", root.nodeId, "Other branch");
    tables.NODES.push(root, selected, sibling);
    const originals = JSON.stringify(tables.NODES);
    const save = (model, apiKey) => handler(buildEvent({ method: "POST", path: "/v1/me/settings", userId, body: { llmProvider: "openai", model, apiKey } }));
    const ask = (baseNodeId, message) => handler(buildEvent({ method: "POST", path: "/v1/chat", userId, body: { topicId, baseNodeId, message } }));
    const expectRequest = (model, key, messages) => global.fetch.mockImplementationOnce(async (_url, init) => {
      const payload = JSON.parse(init.body);
      expect(payload.model).toBe(model);
      expect(init.headers.Authorization).toBe(`Bearer ${key}`);
      expect(payload.messages.map((m) => m.content)).toEqual(messages);
      return { ok: true, json: async () => ({ choices: [{ message: { content: "New answer" } }] }) };
    });
    await save("first-model", "sk-first-key");
    expectRequest("first-model", "sk-first-key", [...root.messages, ...selected.messages].map((m) => m.content).concat("Continue selected branch"));
    expect((await ask(selected.nodeId, "Continue selected branch")).statusCode).toBe(200);
    await save("second-model", "sk-second-key");
    expectRequest("second-model", "sk-second-key", root.messages.map((m) => m.content).concat("Start another branch"));
    expect((await ask(root.nodeId, "Start another branch")).statusCode).toBe(200);
    expect(JSON.stringify(tables.NODES.slice(0, 3))).toBe(originals);
    expect(tables.USER_SETTINGS).toHaveLength(1);
  });

  it("retains a key only for the same provider and requires a new key when switching", async () => {
    const userId = "settings-user";
    const save = (body) => handler(buildEvent({ method: "POST", path: "/v1/me/settings", userId, body }));
    const initial = await save({ llmProvider: "openai", model: "gpt-4o-mini", apiKey: "sk-initial-test" });
    expect(initial.statusCode).toBe(200);
    expect(initial.body).not.toContain("sk-initial-test");
    const encrypted = tables.USER_SETTINGS[0].apiKeys[0].apiKeyEncrypted;
    const edit = await save({ llmProvider: "openai", model: "custom-openai-model" });
    expect(edit.statusCode).toBe(200);
    expect(tables.USER_SETTINGS[0].apiKeys[0].apiKeyEncrypted).toBe(encrypted);
    expect(tables.USER_SETTINGS[0].model).toBe("custom-openai-model");
    const change = await save({ llmProvider: "gemini", model: "gemini-3.5-flash-lite" });
    expect(change.statusCode).toBe(400);
    expect(JSON.parse(change.body).error.code).toBe("LLM_API_KEY_MISSING");
    expect(tables.USER_SETTINGS[0].llmProvider).toBe("openai");
    const newKey = await save({ llmProvider: "gemini", model: "gemini-3.5-flash-lite", apiKey: "AIza-new-test" });
    expect(newKey.statusCode).toBe(200);
    expect(tables.USER_SETTINGS[0].llmProvider).toBe("gemini");
    expect(tables.USER_SETTINGS[0].apiKeys).toHaveLength(2);
    expect(tables.USER_SETTINGS[0].apiKeys[0].apiKeyEncrypted).toBe(encrypted);
    expect(tables.USER_SETTINGS[0].apiKeys[1].apiKeyEncrypted).not.toBe(encrypted);
    expect(newKey.body).not.toContain("AIza-new-test");
  });

  it("requires an initial key", async () => {
    const res = await handler(buildEvent({ method: "POST", path: "/v1/me/settings", userId: "new-settings-user", body: { llmProvider: "openai", model: "gpt-4o-mini" } }));
    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.body).error.code).toBe("LLM_API_KEY_MISSING");
    expect(tables.USER_SETTINGS).toHaveLength(0);
  });

  it.each([
    ["gemini", "gemini-3.5-flash-lite"],
    ["anthropic", "claude-haiku-5-5"],
    ["openrouter", "openai/gpt-4o-mini"],
  ])("repairs the old default when calling %s", async (provider, model) => {
    const userId = `model-${provider}`;
    tables.TOPICS.push({ userId, topicId: "topic#model", name: "Model test", createdAt: now(), updatedAt: now() });
    tables.USER_SETTINGS.push({ userId, llmProvider: provider, model: "gpt-4o-mini", apiKeyEncrypted: Buffer.from("test-key").toString("base64") });
    global.fetch.mockImplementationOnce(async (url, init) => {
      const payload = JSON.parse(init.body);
      if (provider === "gemini") expect(url).toContain(`/models/${model}:generateContent`);
      else expect(payload.model).toBe(model);
      return { ok: true, json: async () => provider === "gemini"
        ? { candidates: [{ content: { parts: [{ text: "Gemini reply" }] } }] }
        : provider === "anthropic" ? { content: [{ type: "thinking", thinking: "internal" }, { type: "text", text: "Claude reply" }] }
        : { choices: [{ message: { content: "OpenRouter reply" } }] } };
    });
    const res = await handler(buildEvent({ method: "POST", path: "/v1/chat", userId, body: { topicId: "topic#model", message: "Hello" } }));
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).node.messages[1].content).toContain("reply");
  });
});

it("invalidates a cached key when another Lambda worker changes the encrypted settings", async () => {
  const userId = "key-cache-user";
  const save = (apiKey) => handler(buildEvent({ method: "POST", path: "/v1/me/settings", userId, body: { llmProvider: "openai", model: "gpt-4o-mini", apiKey } }));
  const first = JSON.parse((await save("old-key-01")).body);
  const firstCiphertext = tables.USER_SETTINGS[0].apiKeys[0].apiKeyEncrypted;
  const second = JSON.parse((await save("new-key-02")).body);
  await handler(buildEvent({ method: "POST", path: "/v1/me/settings", userId, body: { action: "revealApiKey" } }));
  tables.USER_SETTINGS[0].apiKeys[0].apiKeyEncrypted = firstCiphertext;
  tables.USER_SETTINGS[0].apiKeys[0].apiKeyMasked = first.apiKeyMasked;
  const current = JSON.parse((await handler(buildEvent({ method: "GET", path: "/v1/me/settings", userId }))).body);
  expect(current.apiKeyMasked).toBe(first.apiKeyMasked);
  expect(current.apiKeyMasked).not.toBe(second.apiKeyMasked);
  const reveal = await handler(buildEvent({ method: "POST", path: "/v1/me/settings", userId, body: { action: "revealApiKey" } }));
  expect(JSON.parse(reveal.body).apiKey).toBe("old-key-01");
});

describe("multiple API keys", () => {
  const request = (userId, body) => handler(buildEvent({ method: "POST", path: "/v1/me/settings", userId, body }));
  it("migrates a legacy key without losing it and keeps same-service keys independent", async () => {
    const userId = "legacy-multiple";
    const ciphertext = Buffer.from("sk-legacy-secret").toString("base64");
    tables.USER_SETTINGS.push({ userId, llmProvider: "openai", model: "gpt-4o-mini", apiKeyEncrypted: ciphertext });
    const legacy = JSON.parse((await handler(buildEvent({ method: "GET", path: "/v1/me/settings", userId }))).body);
    expect(legacy.activeApiKeyId).toBe("legacy");
    expect(legacy.apiKeys).toHaveLength(1);
    expect(legacy.apiKeys[0].id).toBe("legacy");
    const added = await request(userId, { action: "addApiKey", name: "Work", llmProvider: "openai", apiKey: "sk-work-secret", activate: false });
    expect(added.statusCode).toBe(200);
    const result = JSON.parse(added.body), workId = result.addedKeyId;
    expect(result.activeApiKeyId).toBe("legacy");
    expect(result.apiKeys).toHaveLength(2);
    expect(tables.USER_SETTINGS[0].apiKeys[0].apiKeyEncrypted).toBe(ciphertext);
    expect(tables.USER_SETTINGS[0].apiKeyEncrypted).toBeUndefined();
    expect(added.body).not.toContain("sk-work-secret");
    expect(added.body).not.toContain(ciphertext);
    const selected = JSON.parse((await request(userId, { action: "selectApiKey", keyId: workId, model: "gpt-4o-mini" })).body);
    expect(selected.activeApiKeyId).toBe(workId);
    expect(selected.apiKeys).toHaveLength(2);
    const renamed = JSON.parse((await request(userId, { action: "updateApiKey", keyId: "legacy", name: "Personal" })).body);
    expect(renamed.activeApiKeyId).toBe(workId);
    expect(renamed.apiKeys[0].name).toBe("Personal");
    expect(JSON.parse((await request(userId, { action: "revealApiKey", keyId: "legacy" })).body).apiKey).toBe("sk-legacy-secret");
    await request(userId, { action: "updateApiKey", keyId: workId, name: "Work", apiKey: "sk-rotated-work" });
    expect(JSON.parse((await request(userId, { action: "revealApiKey", keyId: workId })).body).apiKey).toBe("sk-rotated-work");
    const inactiveDelete = JSON.parse((await request(userId, { action: "deleteApiKey", keyId: "legacy" })).body);
    expect(inactiveDelete.activeApiKeyId).toBe(workId);
    expect(inactiveDelete.apiKeyMasked).toBeTruthy();
    const other = JSON.parse((await request(userId, { action: "addApiKey", name: "Spare", llmProvider: "gemini", apiKey: "AIza-spare", activate: false })).body);
    const activeDelete = JSON.parse((await request(userId, { action: "deleteApiKey", keyId: workId })).body);
    expect(activeDelete.activeApiKeyId).toBeNull();
    expect(activeDelete.apiKeyMasked).toBeNull();
    expect(activeDelete.apiKeys).toHaveLength(1);
    expect(activeDelete.apiKeys[0].id).toBe(other.addedKeyId);
  });

  it("updates models in key details without selecting an inactive key", async () => {
    const userId = "edit-model-details";
    const first = JSON.parse((await request(userId, { action: "addApiKey", name: "One", llmProvider: "openai", apiKey: "sk-one", activate: true })).body);
    const second = JSON.parse((await request(userId, { action: "addApiKey", name: "Two", llmProvider: "openai", apiKey: "sk-two", activate: false })).body);
    const edited = JSON.parse((await request(userId, { action: "updateApiKey", keyId: second.addedKeyId, model: "custom-model" })).body);
    expect(edited.activeApiKeyId).toBe(first.addedKeyId);
    expect(edited.model).toBe("gpt-4o-mini");
    expect(edited.apiKeys.find((key) => key.id === second.addedKeyId).model).toBe("custom-model");
    const active = JSON.parse((await request(userId, { action: "updateApiKey", keyId: first.addedKeyId, model: "active-model" })).body);
    expect(active.model).toBe("active-model");
    const invalid = await request(userId, { action: "updateApiKey", keyId: first.addedKeyId, model: " " });
    expect(invalid.statusCode).toBe(400);
    const unchanged = JSON.parse((await handler(buildEvent({ method: "GET", path: "/v1/me/settings", userId }))).body);
    expect(unchanged.model).toBe("active-model");
  });

  it("uses the selected credential and model, and prevents another user from reading or mutating it", async () => {
    const userId = "switch-credentials";
    const first = JSON.parse((await request(userId, { action: "addApiKey", name: "One", llmProvider: "openai", apiKey: "sk-one", activate: true })).body);
    const second = JSON.parse((await request(userId, { action: "addApiKey", name: "Two", llmProvider: "openai", apiKey: "sk-two", activate: false })).body);
    const before = JSON.stringify(tables.USER_SETTINGS);
    for (const action of ["revealApiKey", "deleteApiKey", "selectApiKey", "updateApiKey"]) {
      const denied = await request("another-user", { action, keyId: first.addedKeyId, model: "custom-model", name: "Changed", apiKey: "sk-foreign" });
      expect(denied.statusCode).toBe(404);
      expect(denied.body).not.toContain("sk-one");
    }
    expect(JSON.stringify(tables.USER_SETTINGS)).toBe(before);
    await request(userId, { action: "selectApiKey", keyId: second.addedKeyId, model: "custom-model" });
    tables.TOPICS.push({ userId, topicId: "topic#key-choice", name: "Key choice", createdAt: now(), updatedAt: now() });
    global.fetch.mockImplementationOnce(async (_url, init) => {
      expect(init.headers.Authorization).toBe("Bearer sk-two");
      expect(JSON.parse(init.body).model).toBe("custom-model");
      return { ok: true, json: async () => ({ choices: [{ message: { content: "Selected key reply" } }] }) };
    });
    expect((await handler(buildEvent({ method: "POST", path: "/v1/chat", userId, body: { topicId: "topic#key-choice", message: "Hello" } }))).statusCode).toBe(200);
    const result = JSON.parse((await request(userId, { action: "selectApiKey", keyId: first.addedKeyId, model: "another-model" })).body);
    expect(result.apiKeys.find((key) => key.id === second.addedKeyId).model).toBe("custom-model");
  });

  it("preserves concurrent additions instead of overwriting one tab with another", async () => {
    const userId = "concurrent-keys";
    const responses = await Promise.all(["One", "Two", "Three"].map((name) => request(userId, { action: "addApiKey", name, llmProvider: "openai", apiKey: `sk-${name}`, activate: false })));
    responses.forEach((response) => expect(response.statusCode).toBe(200));
    const result = JSON.parse((await handler(buildEvent({ method: "GET", path: "/v1/me/settings", userId }))).body);
    expect(result.apiKeys.map((key) => key.name).sort()).toEqual(["One", "Three", "Two"]);
    expect(new Set(result.apiKeys.map((key) => key.id)).size).toBe(3);
  });
});
