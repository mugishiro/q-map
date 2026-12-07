import { describe, expect, it } from "vitest";
import { layoutTree, TREE_COLUMN_GAP, TREE_LABEL_WIDTH, TREE_LEVEL_GAP, type TreeRecord } from "./tree-layout";

const make = (id: number, parent: number | null): TreeRecord => ({ id: `n${id}`, parentId: parent === null ? null : `n${parent}`, createdAt: String(id).padStart(8, "0"), title: `Question ${id}` });
function assertClear(records: TreeRecord[]) {
  const layout = layoutTree(records);
  expect(layout.nodes).toHaveLength(records.length);
  const rows = new Map<number, typeof layout.nodes>();
  for (const node of layout.nodes) {
    expect(Number.isFinite(node.x) && Number.isFinite(node.y)).toBe(true);
    expect(node.x).toBeGreaterThanOrEqual(32);
    expect(node.x + TREE_LABEL_WIDTH + 16).toBeLessThan(layout.width);
    if (node.parentId) {
      const parent = layout.byId.get(node.parentId)!;
      expect(node.y - parent.y).toBe(TREE_LEVEL_GAP);
    }
    const row = rows.get(node.depth) ?? []; row.push(node); rows.set(node.depth, row);
  }
  for (const row of rows.values()) {
    row.sort((a, b) => a.x - b.x);
    for (let i = 1; i < row.length; i++) {
      expect(row[i].x - row[i - 1].x).toBeGreaterThanOrEqual(TREE_COLUMN_GAP);
      expect(row[i].x - 35 - (row[i - 1].x + 16 + TREE_LABEL_WIDTH)).toBeGreaterThanOrEqual(8);
    }
    // Disjoint subtree intervals preserve endpoint order throughout the shared cubic curves.
    const edges = row.filter((node) => node.parentId).map((node) => ({ from: layout.byId.get(node.parentId!)!, to: node }));
    for (let i = 1; i < edges.length; i++) expect(edges[i].from.x).toBeGreaterThanOrEqual(edges[i - 1].from.x);
  }
  return layout;
}

describe("conversation tree layout", () => {
  it("allocates a separate interval for every subtree in the interleaved creation order", () => {
    const graph = assertClear([make(0, null), make(1, 0), make(2, 1), make(3, 0), make(4, 1), make(5, 3), make(6, 2), make(7, 3), make(8, 4), make(9, 6), make(10, 7)]);
    expect(graph.byId.get("n3")!.x).toBeGreaterThan(graph.byId.get("n8")!.x);
    expect(graph.byId.get("n1")!.depth).toBe(graph.byId.get("n3")!.depth);
  });
  it("stays deterministic when records arrive out of order", () => {
    const records = [make(0, null), make(1, 0), make(2, 0), make(3, 1), make(4, 2)];
    expect(layoutTree(records).nodes).toEqual(layoutTree([...records].reverse()).nodes);
  });
  it("handles deep and wide trees without recursion or compressed spacing", () => {
    const depth = layoutTree(Array.from({ length: 20000 }, (_, id) => make(id, id ? id - 1 : null)));
    expect(depth.nodes).toHaveLength(20000);
    expect(depth.nodes[depth.nodes.length - 1].depth).toBe(19999);
    const wide = assertClear(Array.from({ length: 10000 }, (_, id) => make(id, id ? 0 : null)));
    expect(wide.byId.get("n0")!.descendantCount).toBe(9999);
  });
  it("keeps generated trees clear as branches keep arriving", () => {
    let seed = 97;
    const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
    for (let trial = 0; trial < 25; trial++) {
      const records = Array.from({ length: 300 }, (_, id) => make(id, id ? Math.floor(random() * id) : null));
      assertClear(records);
    }
  });
  it("collapses descendants without changing the stored relationships", () => {
    const records = [make(0, null), make(1, 0), make(2, 1), make(3, 0)];
    const collapsed = layoutTree(records, { collapsed: new Set(["n1"]) });
    expect(collapsed.nodes.map((node) => node.id)).not.toContain("n2");
    expect(collapsed.parents.get("n2")).toBe("n1");
    expect(collapsed.byId.get("n1")!.descendantCount).toBe(1);
    expect(layoutTree(records).nodes).toHaveLength(4);
  });
  it("represents extra parents as references and breaks invalid cycles safely", () => {
    const records = [make(0, null), make(1, 0), { ...make(2, 1), parentIds: ["n1", "n0"] }];
    const tree = layoutTree(records);
    expect(tree.byId.get("n2")!.relatedIds).toEqual(["n0"]);
    const cyclic = layoutTree([{ ...make(0, 1) }, make(1, 0), make(2, 1)]);
    expect(cyclic.nodes).toHaveLength(3);
    expect(cyclic.nodes.some((node) => node.parentId === null && node.relatedIds.length === 1)).toBe(true);
  });
});
