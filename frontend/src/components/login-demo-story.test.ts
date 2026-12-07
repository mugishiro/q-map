import { describe, expect, it } from "vitest";
import { createDemoGraph, DEMO_PATTERN_COUNT } from "./login-demo-graph";
import { conversationPath, createDemoStory, STORY_TIMING, storyFrame } from "./login-demo-story";

describe("conversation walkthrough", () => {
  it("keeps the selected path and chat history together through every pattern", () => {
    for (let pattern = 0; pattern < DEMO_PATTERN_COUNT; pattern++) {
      const graph = createDemoGraph(pattern);
      const story = createDemoStory(graph);
      expect(story.duration).toBeGreaterThan(60000);
      expect(story.phases.filter((phase) => phase.kind === "grow")).toHaveLength(graph.length - 1);
      for (const phase of story.phases) {
        for (const fraction of [0, 0.5, 0.9]) {
          const frame = storyFrame(story, phase.start + fraction * (phase.end - phase.start));
          expect(frame.path).toEqual(conversationPath(graph, frame.selected));
          expect(frame.selected).toBeLessThanOrEqual(phase.created);
          frame.path.forEach((node, index) => {
            if (index > 0) expect(graph[node].parent).toBe(frame.path[index - 1]);
          });
        }
        if (phase.kind === "read") expect(phase.end - phase.start).toBeGreaterThanOrEqual(3200);
        if (phase.kind === "grow") expect(phase.end - phase.start).toBeGreaterThanOrEqual(2000);
      }
    }
  });

  it("returns to a parent before typing a different branch, preserving the old one", () => {
    const story = createDemoStory(createDemoGraph(0));
    const typing = story.phases.find((phase) => phase.kind === "type" && phase.node === 3)!;
    const before = storyFrame(story, typing.start + STORY_TIMING.type / 2);
    expect(before.selected).toBe(1);
    expect(before.path).toEqual([0, 1]);
    expect(before.phase.created).toBe(2);
    const growing = storyFrame(story, typing.end + STORY_TIMING.grow / 2);
    expect(growing.path).toEqual([0, 1, 3]);
    const revisit = story.phases.find((phase) => phase.kind === "select" && phase.from === 3 && phase.node === 2)!;
    const after = storyFrame(story, revisit.end - 1);
    expect(after.path).toEqual([0, 1, 2]);
    expect(after.phase.created).toBe(3);
  });

  it("gives nodes and messages the same short, localized topic labels", () => {
    for (let pattern = 0; pattern < DEMO_PATTERN_COUNT; pattern++) {
      for (const language of ["ja", "en"] as const) {
        const story = createDemoStory(createDemoGraph(pattern), language);
        for (const exchange of story.exchanges) {
          expect(exchange.label.length).toBeLessThanOrEqual(language === "ja" ? 6 : 14);
          expect(exchange.question.length).toBeGreaterThan(3);
          expect(exchange.answer.length).toBeGreaterThan(3);
        }
      }
    }
  });
});
