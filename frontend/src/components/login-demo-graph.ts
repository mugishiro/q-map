import { layoutTree, type TreeRecord } from "./tree-layout";
export { growBranch, smoothProgress } from "./tree-geometry";

// Example conversations specify relationships only, just like the real API data.
const parentsByPattern: number[][] = [
  [-1, 0, 1, 1, 2, 3, 4],
  [-1, 0, 1, 1, 2, 3, 3],
  [-1, 0, 1, 1, 2, 2, 3],
  [-1, 0, 1, 1, 1, 2, 3],
  [-1, 0, 1, 2, 2, 3, 4],
  [-1, 0, 1, 1, 2, 2, 4],
  [-1, 0, 0, 1, 2, 3, 3],
  [-1, 0, 0, 1, 2, 2, 4],
  [-1, 0, 1, 1, 2, 2, 2],
  [-1, 0, 0, 1, 2, 3, 4],
  [-1, 0, 1, 1, 1, 2, 2],
  [-1, 0, 1, 1, 2, 3, 5],
  [-1, 0, 0, 0, 1, 2, 3],
  [-1, 0, 0, 1, 1, 2, 4],
  [-1, 0, 0, 1, 2, 4, 4],
  [-1, 0, 1, 2, 2, 2, 4],
  [-1, 0, 1, 1, 2, 3, 4, 4],
  [-1, 0, 1, 1, 2, 3, 3, 5],
  [-1, 0, 1, 1, 2, 2, 3, 6],
  [-1, 0, 0, 1, 2, 3, 4, 4],
  [-1, 0, 0, 1, 2, 2, 4, 5],
  [-1, 0, 1, 2, 2, 3, 4, 4],
  [-1, 0, 1, 1, 1, 2, 3, 4],
  [-1, 0, 0, 0, 1, 2, 3, 5],
];
export const DEMO_PATTERN_COUNT = parentsByPattern.length * 2;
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
  const parents = parentsByPattern[Math.floor(pattern / 2)];
  const records: TreeRecord[] = parents.map((parent, index) => ({
    id: `node-${index}`, parentId: parent < 0 ? null : `node-${parent}`, createdAt: String(index).padStart(6, "0"),
  }));
  const layout = layoutTree(records, { mirror: pattern % 2 === 1 });
  return records.map((record, index) => {
    const node = layout.byId.get(record.id)!;
    return { id: record.id, x: node.x, y: node.y, parent: parents[index], depth: node.depth,
      children: node.children, descendantCount: node.descendantCount };
  });
}
