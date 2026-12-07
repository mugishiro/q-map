import { branchControls, type Point } from "./tree-geometry";

type Placement = [parent: number, lane: number, row: number];

const basePatterns: Placement[][] = [
  [
    [-1, 1, 0],
    [0, 1, 1],
    [1, 1, 2], [1, 3, 2],
    [2, 1, 3], [3, 3, 3],
    [4, 1, 4], [4, 2, 4], [5, 4, 4],
    [6, 1, 5], [7, 2, 5],
  ],
  [
    [-1, 2, 0],
    [0, 2, 1],
    [1, 1, 2], [1, 3, 2],
    [2, 1, 3], [3, 3, 3],
    [4, 0, 4], [4, 2, 4], [5, 3, 4],
    [6, 0, 5], [7, 2, 5], [8, 4, 5],
  ],
  [
    [-1, 3, 0],
    [0, 3, 1],
    [1, 1, 2], [1, 3, 2],
    [2, 1, 3], [3, 3, 3],
    [4, 0, 4], [4, 1, 4], [5, 2, 4], [5, 4, 4],
    [7, 1, 5], [8, 2, 5],
  ],
  [
    [-1, 2, 0],
    [0, 2, 1],
    [1, 0, 2], [1, 2, 2], [1, 4, 2],
    [2, 0, 3], [3, 2, 3], [4, 4, 3],
    [6, 1, 4], [6, 3, 4],
    [8, 1, 5], [9, 3, 5],
  ],
  [
    [-1, 1, 0],
    [0, 1, 1],
    [1, 1, 2],
    [2, 2, 3], [2, 0, 3],
    [3, 2, 4], [3, 4, 4], [4, 0, 4],
    [5, 2, 5], [6, 4, 5], [7, 0, 5],
  ],
  [
    [-1, 2, 0],
    [0, 2, 1],
    [1, 1, 2], [1, 3, 2],
    [2, 0, 3], [2, 2, 3], [3, 4, 3],
    [4, 0, 4], [5, 2, 4], [6, 4, 4],
    [8, 1, 5], [8, 3, 5],
  ],
  [
    [-1, 2, 0],
    [0, 1, 1], [0, 3, 1],
    [1, 1, 2], [2, 3, 2],
    [3, 0, 3], [3, 2, 3], [4, 4, 3],
    [5, 0, 4], [6, 2, 4], [7, 4, 4],
    [9, 1, 5], [9, 3, 5],
  ],
  [
    [-1, 0, 0],
    [0, 0, 1], [0, 2, 1],
    [1, 0, 2], [2, 2, 2], [2, 4, 2],
    [3, 0, 3], [4, 2, 3], [5, 4, 3],
    [7, 1, 4], [7, 3, 4],
    [9, 1, 5], [10, 4, 5],
  ],
  [
    [-1, 3, 0],
    [0, 3, 1],
    [1, 2, 2], [1, 4, 2],
    [2, 1, 3], [2, 3, 3], [3, 4, 3],
    [4, 0, 4], [4, 2, 4], [5, 3, 4], [6, 4, 4],
    [7, 0, 5], [9, 3, 5],
  ],
  [
    [-1, 1, 0],
    [0, 0, 1], [0, 2, 1],
    [1, 0, 2], [2, 2, 2],
    [3, 0, 3], [4, 2, 3], [4, 4, 3],
    [5, 0, 4], [6, 1, 4], [7, 4, 4],
    [9, 1, 5], [10, 3, 5],
  ],
  [
    [-1, 2, 0],
    [0, 2, 1],
    [1, 0, 2], [1, 2, 2], [1, 4, 2],
    [2, 0, 3], [3, 1, 3], [3, 3, 3], [4, 4, 3],
    [5, 0, 4], [6, 1, 4], [7, 3, 4],
    [10, 1, 5], [11, 3, 5],
  ],
  [
    [-1, 1, 0],
    [0, 1, 1],
    [1, 1, 2], [1, 4, 2],
    [2, 0, 3], [2, 2, 3], [3, 4, 3],
    [4, 0, 4], [5, 1, 4], [5, 3, 4],
    [7, 0, 5], [8, 1, 5], [9, 3, 5],
  ],
];

// Each composition also has a reflected version, with the same parent relationships.
const patterns = basePatterns.flatMap((pattern) => [
  pattern,
  pattern.map(([parent, lane, row]): Placement => [parent, 4 - lane, row]),
]);

export const DEMO_PATTERN_COUNT = patterns.length;
export const BRANCH_DURATION = 1100;
export const DEMO_INTERVAL = 12000;
export const DEMO_FADE_DURATION = 400;

export type DemoNode = {
  id: string;
  x: number;
  y: number;
  parent: number;
  branch: boolean;
  delay: number;
};

export function chooseDemoPattern(previous: number | null, random = Math.random): number {
  if (previous === null || !Number.isInteger(previous) || previous < 0 || previous >= DEMO_PATTERN_COUNT) {
    return Math.floor(random() * DEMO_PATTERN_COUNT);
  }
  const choice = Math.floor(random() * (DEMO_PATTERN_COUNT - 1));
  return choice >= previous ? choice + 1 : choice;
}

export function createDemoGraph(pattern: number): DemoNode[] {
  const graph: DemoNode[] = [];
  const siblings = new Map<number, number>();
  for (const [parent, lane, row] of patterns[pattern]) {
    const sibling = siblings.get(parent) ?? 0;
    siblings.set(parent, sibling + 1);
    graph.push({
      id: `node-${graph.length}`,
      x: 48 + lane * 64,
      y: 32 + row * 56,
      parent,
      branch: parent >= 0 && (graph[parent].branch || sibling > 0),
      delay: parent < 0 ? 0 : graph[parent].delay + 900 + sibling * 240,
    });
  }
  return graph;
}

export const smoothProgress = (value: number) => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * t * (t * (t * 6 - 15) + 10);
};

const mix = (a: Point, b: Point, t: number): Point => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

// Subdivide the curve so its visible endpoint and the moving node are the same point.
export function growBranch(start: Point, end: Point, progress: number) {
  const t = smoothProgress(progress);
  const [control1, control2] = branchControls(start, end);
  const a = mix(start, control1, t);
  const b = mix(control1, control2, t);
  const c = mix(control2, end, t);
  const d = mix(a, b, t);
  const e = mix(b, c, t);
  const tip = mix(d, e, t);
  return { tip, path: `M ${start.x} ${start.y} C ${a.x} ${a.y}, ${d.x} ${d.y}, ${tip.x} ${tip.y}` };
}
