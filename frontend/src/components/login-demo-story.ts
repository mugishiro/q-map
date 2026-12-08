import type { Language } from "../i18n";
import type { DemoNode } from "./login-demo-graph";
import { demoExamples } from "./login-demo-examples";
export const DEMO_EXAMPLE_COUNT = demoExamples.length;

type Exchange = { label: string; question: string; answer: string };

export const DEMO_MOTION = { moveDuration: 220, growDuration: 1000 };
export const STORY_TIMING = {
  intro: 2000, select: 850, type: 800,
  grow: DEMO_MOTION.moveDuration + DEMO_MOTION.growDuration + 80,
  answer: 350, read: 2000,
};
export type StoryPhase = { kind: "select" | "type" | "grow" | "answer" | "read"; start: number; end: number; from: number; node: number; created: number };
export type DemoStory = { graph: DemoNode[]; exchanges: Exchange[]; phases: StoryPhase[]; duration: number };

export function conversationPath(graph: DemoNode[], index: number): number[] {
  const path: number[] = [];
  for (let current = index; current >= 0; current = graph[current].parent) path.unshift(current);
  return path;
}

export function createDemoStory(graph: DemoNode[], language: Language = "ja", example = 0): DemoStory {
  const children = graph.map((_, parent) => graph.flatMap((node, index) => node.parent === parent ? [index] : []));
  const fork = children.findIndex((items) => items.length > 1);
  const routes: Array<{ route: number; depth: number } | undefined> = [];
  const text = demoExamples[example % DEMO_EXAMPLE_COUNT][language];
  const exchanges = graph.map((node, index) => {
    const sibling = node.parent < 0 ? 0 : children[node.parent].indexOf(index);
    const inherited = routes[node.parent];
    const route = node.parent === fork ? { route: sibling % 3, depth: 0 }
      : inherited ? { route: inherited.route, depth: inherited.depth + 1 } : undefined;
    routes[index] = route;
    const [label, question, answer] = route ? text.routes[route.route][route.depth] : text.common[node.depth];
    return { label, question, answer };
  });

  const phases: StoryPhase[] = [];
  let time = 0;
  let active = 0;
  const add = (kind: StoryPhase["kind"], duration: number, node: number, created: number) => {
    phases.push({ kind, start: time, end: time + duration, from: active, node, created });
    time += duration;
  };
  add("read", STORY_TIMING.intro, 0, 0);
  for (let node = 1; node < graph.length; node++) {
    const parent = graph[node].parent;
    if (active !== parent) {
      add("select", STORY_TIMING.select, parent, node - 1);
      active = parent;
    }
    add("type", STORY_TIMING.type, node, node - 1);
    add("grow", STORY_TIMING.grow, node, node);
    active = node;
    add("answer", STORY_TIMING.answer, node, node);
    add("read", STORY_TIMING.read, node, node);
  }
  return { graph, exchanges, phases, duration: time };
}

export function storyFrame(story: DemoStory, elapsed: number) {
  const phase = story.phases.find((item) => elapsed < item.end) ?? story.phases[story.phases.length - 1];
  const progress = Math.max(0, Math.min(1, (elapsed - phase.start) / (phase.end - phase.start)));
  const selected = phase.kind === "type" ? story.graph[phase.node].parent
    : phase.kind === "select" && progress < 0.65 ? phase.from : phase.node;
  return { phase, progress, selected, path: conversationPath(story.graph, selected) };
}
