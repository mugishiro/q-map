import { describe, expect, it } from "vitest";
import { chooseDemoPattern, createDemoGraph, DEMO_PATTERN_COUNT, layoutDemoGraph, growBranch, smoothProgress } from "./login-demo-graph";
import { branchPath } from "./tree-geometry";
import { TREE_LEVEL_GAP, layoutTree } from "./tree-layout";

describe("login animation patterns", () => {
  it("always chooses a different pattern when a previous one is available", () => {
    for (let previous = 0; previous < DEMO_PATTERN_COUNT; previous++) {
      for (const random of [0, 0.2, 0.5, 0.99]) {
        const next = chooseDemoPattern(previous, () => random);
        expect(next).not.toBe(previous);
        expect(next).toBeGreaterThanOrEqual(0);
        expect(next).toBeLessThan(DEMO_PATTERN_COUNT);
      }
    }
  });

  it("provides distinct connected trees with space around every node", () => {
    expect(DEMO_PATTERN_COUNT).toBeGreaterThanOrEqual(24);
    const signatures = new Set<string>();
    for (let index = 0; index < DEMO_PATTERN_COUNT; index++) {
      const graph = createDemoGraph(index);
      signatures.add(JSON.stringify(graph.map(({ x, y, parent }) => [x, y, parent])));
      expect(graph.filter((node) => node.parent < 0)).toHaveLength(1);
      expect(new Set(graph.map((node) => `${node.x},${node.y}`)).size).toBe(graph.length);
      graph.forEach((node, position) => {
        expect(node.x).toBeGreaterThan(16);
        expect(Number.isFinite(node.x)).toBe(true);
        expect(node.y).toBeGreaterThan(16);
        expect(node.y).toBe(40 + node.depth * TREE_LEVEL_GAP);
        if (node.parent >= 0) {
          expect(node.parent).toBeLessThan(position);
          expect(graph[node.parent].y).toBeLessThan(node.y);
        }
      });
    }
    expect(signatures.size).toBe(DEMO_PATTERN_COUNT);
  });
  it("matches the live layout at every step and puts a leaf's first child directly below it", () => {
    for (let pattern = 0; pattern < DEMO_PATTERN_COUNT; pattern++) {
      const graph = createDemoGraph(pattern);
      for (let created = 1; created < graph.length; created++) {
        const layout = layoutDemoGraph(graph, created);
        const records = graph.slice(0, created + 1).map((node, index) => ({ id: node.id,
          parentId: node.parent < 0 ? null : graph[node.parent].id, createdAt: String(index).padStart(6, "0") }));
        expect(layout).toEqual(layoutTree(records));
        const added = graph[created];
        if (!graph.slice(0, created).some((node) => node.parent === added.parent)) {
          const node = layout.byId.get(added.id)!;
          const parent = layout.byId.get(graph[added.parent].id)!;
          expect(node.x).toBe(parent.x);
          expect(node.y - parent.y).toBe(TREE_LEVEL_GAP);
        }
      }
    }
  });

});

describe("growing branches", () => {
  it("travels continuously from the parent center to the destination center", () => {
    const start = { x: 48, y: 32 };
    const end = { x: 176, y: 88 };
    expect(growBranch(start, end, 0).tip).toEqual(start);
    expect(growBranch(start, end, 1).tip).toEqual(end);
    let last = start;
    for (let index = 1; index <= 100; index++) {
      const point = growBranch(start, end, index / 100).tip;
      expect(point.x).toBeGreaterThanOrEqual(last.x);
      expect(point.y).toBeGreaterThanOrEqual(last.y);
      expect(Math.hypot(point.x - last.x, point.y - last.y)).toBeLessThan(8);
      last = point;
    }
  });

  it("stays at the endpoints outside the animation interval", () => {
    expect(smoothProgress(-1)).toBe(0);
    expect(smoothProgress(2)).toBe(1);
    expect(smoothProgress(0.5)).toBe(0.5);
  });

  it("finishes with the same curve used in the real conversation tree", () => {
    for (let index = 0; index < DEMO_PATTERN_COUNT; index++) {
      const graph = createDemoGraph(index);
      for (const node of graph) {
        if (node.parent >= 0) {
          expect(growBranch(graph[node.parent], node, 1).path).toBe(branchPath(graph[node.parent], node));
        }
      }
    }
  });
});
