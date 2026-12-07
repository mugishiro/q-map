import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { layoutTree, type TreeRecord } from "./tree-layout";
import { TREE_GROW_DURATION, TREE_MOVE_DURATION, growBranch } from "./tree-geometry";
import { useTreeMotion } from "./useTreeMotion";

const make = (id: string, parentId: string | null, title = id): TreeRecord => ({ id, parentId, title, createdAt: id });
describe("shared tree motion", () => {
  let now = 0;
  let request: FrameRequestCallback;
  beforeEach(() => {
    now = 0;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    vi.stubGlobal("requestAnimationFrame", vi.fn((callback) => { request = callback; return 1; }));
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
  });
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });
  it("grows from the parent's center and keeps the label hidden until arrival", () => {
    const first = layoutTree([make("root", null)]);
    const next = layoutTree([make("root", null), make("new", "root")]);
    const { result, rerender } = renderHook(({ nodes }) => useTreeMotion(nodes, false), { initialProps: { nodes: first.nodes } });
    rerender({ nodes: next.nodes });
    expect(result.current.get("new")!.opacity).toBe(0);
    act(() => { now = TREE_GROW_DURATION / 2; request(now); });
    const parent = result.current.get("root")!;
    const child = result.current.get("new")!;
    const expected = growBranch(parent, next.byId.get("new")!, 0.5);
    expect(child.path).toBe(expected.path);
    expect({ x: child.x, y: child.y }).toEqual(expected.tip);
    expect(child.labelOpacity).toBe(0);
    act(() => { now = TREE_GROW_DURATION; request(now); });
    expect(result.current.get("new")!.labelOpacity).toBe(1);
    expect(result.current.get("new")!.y).toBe(next.byId.get("new")!.y);
  });
  it("keeps the original growth progress when a pending ID becomes permanent", () => {
    const initial = layoutTree([make("root", null)]);
    const pending = layoutTree([make("root", null), make("temp-question", "root", "Same question")]);
    const saved = layoutTree([make("root", null), make("saved-question", "root", "Same question")]);
    const { result, rerender } = renderHook(({ nodes }) => useTreeMotion(nodes, false), { initialProps: { nodes: initial.nodes } });
    rerender({ nodes: pending.nodes });
    act(() => { now = TREE_GROW_DURATION / 2; request(now); });
    const halfway = result.current.get("temp-question")!;
    rerender({ nodes: saved.nodes });
    expect(result.current.get("saved-question")!.y).toBe(halfway.y);
    expect(result.current.get("saved-question")!.labelOpacity).toBe(0);
  });
  it("shows existing history immediately when switching conversations", () => {
    const first = layoutTree([make("root1", null), make("child1", "root1")]);
    const second = layoutTree([make("root2", null), make("child2", "root2")]);
    const { result, rerender } = renderHook(({ nodes }) => useTreeMotion(nodes, false), { initialProps: { nodes: first.nodes } });
    rerender({ nodes: second.nodes });
    expect(result.current.get("child2")!.opacity).toBe(1);
    expect(result.current.get("child2")!.labelOpacity).toBe(1);
  });
  it("waits for new subtree space before revealing expanded branches", () => {
    const records = [make("root", null), make("a", "root"), make("b", "root"), make("c", "a"), make("d", "a")];
    const full = layoutTree(records);
    const folded = layoutTree(records, { collapsed: new Set(["a"]) });
    const { result, rerender } = renderHook(({ nodes }) => useTreeMotion(nodes, false), { initialProps: { nodes: full.nodes } });
    rerender({ nodes: folded.nodes });
    act(() => { now = TREE_MOVE_DURATION; request(now); });
    rerender({ nodes: full.nodes });
    act(() => { now += TREE_MOVE_DURATION; request(now); });
    expect(result.current.get("c")!.labelOpacity).toBe(1);
  });
  it("expands immediately when reduced motion is requested", () => {
    const records = [make("root", null), make("a", "root"), make("b", "root"), make("c", "a"), make("d", "a")];
    const full = layoutTree(records);
    const folded = layoutTree(records, { collapsed: new Set(["a"]) });
    const { result, rerender } = renderHook(({ nodes }) => useTreeMotion(nodes, true), { initialProps: { nodes: full.nodes } });
    rerender({ nodes: folded.nodes });
    rerender({ nodes: full.nodes });
    expect(result.current.get("c")!.opacity).toBe(1);
    expect(result.current.get("c")!.labelOpacity).toBe(1);
  });
});
