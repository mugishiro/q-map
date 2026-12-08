import { describe, expect, it } from "vitest";
import { createDemoGraph, DEMO_PATTERN_COUNT } from "./login-demo-graph";
import { conversationPath, createDemoStory, DEMO_EXAMPLE_COUNT, STORY_TIMING, storyFrame } from "./login-demo-story";

describe("conversation walkthrough", () => {
  it("keeps the selected path and chat history together through every pattern", () => {
    for (let pattern = 0; pattern < DEMO_PATTERN_COUNT; pattern++) {
      const graph = createDemoGraph(pattern);
      const story = createDemoStory(graph);
      expect(story.duration).toBeGreaterThan(20000);
      expect(story.duration).toBeLessThan(58000);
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
        if (phase.kind === "read") expect(phase.end - phase.start).toBe(phase.created === 0 ? STORY_TIMING.intro : STORY_TIMING.read);
        if (phase.kind === "grow") expect(phase.end - phase.start).toBe(STORY_TIMING.grow);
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
    const labels = [["オムレツ", "チャーハン", "卵スープ"], ["公園", "水族館", "図書館"], ["お礼", "飲み物の注文", "道を聞く"], ["机", "本棚", "洋服"], ["おにぎり", "サンドイッチ", "焼きそば"], ["本", "お菓子", "マグカップ"]];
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

  it("continues several questions before revisiting a parent and preserves the completed branch", () => {
    for (let pattern = 0; pattern < DEMO_PATTERN_COUNT; pattern++) {
      const story = createDemoStory(createDemoGraph(pattern));
      let questions = 0, revisits = 0;
      for (const phase of story.phases) {
        if (phase.kind === "grow") questions++;
        if (phase.kind !== "select") continue;
        expect(questions).toBeGreaterThanOrEqual(2);
        if (!revisits) {
          const firstBranch = story.phases.find((item) => item.kind === "grow" && item.node === phase.created + 1)!;
          expect(firstBranch.start).toBeLessThan(27000);
        }
        const frame = storyFrame(story, phase.end - 1);
        expect(frame.selected).toBe(phase.node);
        expect(frame.phase.created).toBe(phase.created);
        expect(frame.path).not.toContain(phase.from);
        questions = 0; revisits++;
      }
      expect(revisits).toBeGreaterThan(0);
    }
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
