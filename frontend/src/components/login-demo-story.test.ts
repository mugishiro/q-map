import { describe, expect, it } from "vitest";
import { createDemoGraph, DEMO_PATTERN_COUNT } from "./login-demo-graph";
import { conversationPath, createDemoStory, DEMO_EXAMPLE_COUNT, STORY_TIMING, storyFrame } from "./login-demo-story";

describe("conversation walkthrough", () => {
  it("keeps the selected path and chat history together through every pattern", () => {
    for (let pattern = 0; pattern < DEMO_PATTERN_COUNT; pattern++) {
      const graph = createDemoGraph(pattern);
      const story = createDemoStory(graph);
      expect(story.duration).toBeGreaterThan(35000);
      expect(story.duration).toBeLessThan(65000);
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

  it("only returns to an existing node to immediately continue with a new question", () => {
    for (let pattern = 0; pattern < DEMO_PATTERN_COUNT; pattern++) {
      const story = createDemoStory(createDemoGraph(pattern));
      story.phases.forEach((phase, index) => {
        if (phase.kind !== "select") return;
        const next = story.phases[index + 1];
        expect(next.kind).toBe("type");
        expect(story.graph[next.node].parent).toBe(phase.node);
      });
    }
  });

  it("starts each alternative with the matching topic rather than skipping its first question", () => {
    const labels = [["晴れの日", "雨の日", "夕方から"], ["炒めもの", "ごはん", "スープ"], ["読む", "聞く", "話す"], ["本", "文具", "作業場所"], ["物語", "エッセイ", "短い作品"], ["電車", "バス", "歩く"]];
    for (let pattern = 0; pattern < DEMO_PATTERN_COUNT; pattern++) {
      const graph = createDemoGraph(pattern);
      const fork = graph.findIndex((node) => node.children.length > 1);
      for (let example = 0; example < DEMO_EXAMPLE_COUNT; example++) {
        const story = createDemoStory(graph, "ja", example);
        expect(graph.flatMap((node, index) => node.parent === fork ? [story.exchanges[index].label] : [])).toEqual(labels[example].slice(0, graph[fork].children.length));
        for (let index = 1; index < graph.length; index++) expect(story.exchanges[index].question).not.toBe(story.exchanges[graph[index].parent].question);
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
        for (let example = 0; example < DEMO_EXAMPLE_COUNT; example++) {
        const story = createDemoStory(createDemoGraph(pattern), language, example);
        for (const exchange of story.exchanges) {
          expect(exchange.label.length).toBeLessThanOrEqual(language === "ja" ? 6 : 14);
          expect(exchange.question.length).toBeGreaterThan(3);
          expect(exchange.answer.length).toBeGreaterThan(3);
        }
        }
      }
    }
  });
});
