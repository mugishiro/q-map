import { layoutTree, type TreeRecord } from "./tree-layout";
export { growBranch, smoothProgress } from "./tree-geometry";

// Example conversations specify relationships only, just like the real API data.
function conversationPatterns(): number[][] {
  const patterns: number[][] = [];
  // Finish several follow-ups before returning to an earlier answer.
  for (const shared of [0, 1, 2]) for (const first of [2, 3]) for (const second of [2, 3, 4]) {
    for (const third of [0, 2, 3]) {
      const parents = [-1];
      const chain = (parent: number, length: number) => {
        const ids: number[] = [];
        for (let step = 0; step < length; step++) {
          parents.push(parent);
          parent = parents.length - 1;
          ids.push(parent);
        }
        return ids;
      };
      const trunk = chain(0, shared);
      const fork = trunk[trunk.length - 1] ?? 0;
      chain(fork, first);
      chain(fork, second);
      chain(fork, third);
      patterns.push(parents);
    }
  }
  return patterns;
}
const parentsByPattern = conversationPatterns();
export const DEMO_PATTERN_COUNT = parentsByPattern.length;
export const DEMO_FADE_DURATION = 400;
export type DemoNode = {
  id: string; x: number; y: number; parent: number; depth: number;
  children: string[]; descendantCount: number;
};

export function chooseDemoPattern(previous: number | null, random = Math.random): number {
  if (previous === null || !Number.isInteger(previous) || previous < 0 || previous >= DEMO_PATTERN_COUNT) {
    return Math.floor(random() * DEMO_PATTERN_COUNT);
  }
  const choice = Math.floor(random() * (DEMO_PATTERN_COUNT - 1));
  return choice >= previous ? choice + 1 : choice;
}

export function createDemoGraph(pattern: number): DemoNode[] {
  const parents = parentsByPattern[pattern];
  const records: TreeRecord[] = parents.map((parent, index) => ({
    id: `node-${index}`, parentId: parent < 0 ? null : `node-${parent}`, createdAt: String(index).padStart(6, "0"),
  }));
  const layout = layoutTree(records);
  return records.map((record, index) => {
    const node = layout.byId.get(record.id)!;
    return { id: record.id, x: node.x, y: node.y, parent: parents[index], depth: node.depth,
      children: node.children, descendantCount: node.descendantCount };
  });
}

// Lay out only questions that already exist, exactly as TreeView does.
export function layoutDemoGraph(graph: DemoNode[], created: number) {
  return layoutTree(graph.slice(0, created + 1).map((node, index) => ({
    id: node.id, parentId: node.parent < 0 ? null : graph[node.parent].id,
    createdAt: String(index).padStart(6, "0"),
  })));
}
