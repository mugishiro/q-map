import { describe, it, expect } from "vitest";
import lambda from "../src/index.ts";

describe("lambda helpers", () => {
  const { letterForDepth, matchPath } = lambda._test;

  it("letterForDepth stays within A-Z", () => {
    expect(letterForDepth(0)).toBe("A");
    expect(letterForDepth(1)).toBe("B");
    expect(letterForDepth(25)).toBe("Z");
    expect(letterForDepth(30)).toBe("Z");
  });

  it("matchPath extracts params", () => {
    const params = matchPath("/v1/topics/abc/nodes", "/v1/topics/{topicId}/nodes");
    expect(params).toEqual({ topicId: "abc" });
    expect(matchPath("/v1/topics/abc", "/v1/topics/{topicId}/nodes")).toBeNull();
  });

  it("decodes topic and node identifiers sent in URLs", () => {
    expect(matchPath("/v1/topics/topic%23abc/nodes", "/v1/topics/{topicId}/nodes"))
      .toEqual({ topicId: "topic#abc" });
    expect(matchPath("/v1/nodes/node%23abc", "/v1/nodes/{nodeId}"))
      .toEqual({ nodeId: "node#abc" });
    expect(matchPath("/v1/nodes/%invalid", "/v1/nodes/{nodeId}"))
      .toBeNull();
  });
});
