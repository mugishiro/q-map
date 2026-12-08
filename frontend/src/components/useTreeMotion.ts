import { useEffect, useRef, useState } from "react";
import { growBranch, smoothProgress, TREE_GROW_DURATION, TREE_MOVE_DURATION } from "./tree-geometry";
import type { LayoutNode, TreeRecord } from "./tree-layout";
import type { TreeFrame } from "./TreeGraphic";

export function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
  useEffect(() => {
    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!media) return;
    const update = () => setReduced(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return reduced;
}
const staticFrame = (node: LayoutNode): TreeFrame => ({ x: node.x, y: node.y, opacity: 1, labelOpacity: 1 });
const identity = (node: LayoutNode) => `${node.parentId ?? ""}\u0000${node.data.title ?? node.data.summary ?? ""}`;

export function useTreeMotion<T extends TreeRecord>(nodes: LayoutNode<T>[], reduced: boolean, { moveDuration = TREE_MOVE_DURATION, growDuration = TREE_GROW_DURATION } = {}) {
  const [frames, setFrames] = useState(() => new Map(nodes.map((node) => [node.id, staticFrame(node)])));
  const current = useRef(frames);
  const previous = useRef<LayoutNode<T>[]>(nodes);
  const seen = useRef(new Set(nodes.map((node) => node.id)));
  const arrivals = useRef(new Map<string, number>());
  const reveals = useRef(new Map<string, number>());
  const initialized = useRef(nodes.length > 0);
  useEffect(() => {
    const start = performance.now();
    const from = new Map(current.current);
    const previousIds = new Set(previous.current.map((node) => node.id));
    const switched = nodes.length > 0 && previous.current.length > 0 && !nodes.some((node) => previousIds.has(node.id));
    const initial = !initialized.current || switched;
    if (switched) { arrivals.current.clear(); reveals.current.clear(); }
    if (nodes.length) initialized.current = true;
    const present = new Set(nodes.map((node) => node.id));
    const removed = new Map(previous.current.filter((node) => !present.has(node.id) && node.id.startsWith("temp-")).map((node) => [identity(node), node.id]));
    const moving = nodes.some((node) => {
      const old = from.get(node.id);
      return old && (old.x !== node.x || old.y !== node.y);
    });
    for (const node of nodes) {
      if (!initial && seen.current.has(node.id) && !from.has(node.id)) reveals.current.set(node.id, start + (moving ? moveDuration : 0));
      if (!seen.current.has(node.id)) {
        // A pending question receives its permanent ID after the API responds.
        const pending = removed.get(identity(node));
        if (pending && from.has(pending)) {
          from.set(node.id, from.get(pending)!);
          const began = arrivals.current.get(pending);
          if (began !== undefined) arrivals.current.set(node.id, began);
          removed.delete(identity(node));
        } else if (!initial && !reduced) {
          arrivals.current.set(node.id, start + (moving ? moveDuration : 0));
        }
        seen.current.add(node.id);
      }
    }
    previous.current = nodes;
    let request = 0;
    const animate = (now: number) => {
      const next = new Map<string, TreeFrame>();
      const move = reduced ? 1 : smoothProgress((now - start) / moveDuration);
      let growing = false;
      for (const node of nodes) {
        const reveal = reduced ? undefined : reveals.current.get(node.id);
        if (reveal !== undefined && now < reveal) {
          next.set(node.id, { ...staticFrame(node), opacity: 0, labelOpacity: 0 });
          growing = true;
          continue;
        }
        const born = arrivals.current.get(node.id);
        const growth = reduced || initial || born === undefined ? 1 : Math.max(0, Math.min(1, (now - born) / growDuration));
        const parent = node.parentId ? next.get(node.parentId) : undefined;
        if (growth < 1 && parent) {
          const branch = growBranch(parent, node, growth);
          next.set(node.id, { ...branch.tip, path: branch.path, opacity: Math.min(1, growth * 5), labelOpacity: 0 });
          growing = true;
        } else {
          const old = from.get(node.id);
          next.set(node.id, {
            x: old ? old.x + (node.x - old.x) * move : node.x,
            y: old ? old.y + (node.y - old.y) * move : node.y,
            opacity: parent || growth === 1 ? 1 : smoothProgress(growth * 5), labelOpacity: 1,
          });
          if (growth < 1) growing = true;
        }
      }
      current.current = next;
      setFrames(next);
      if (!reduced && (growing || (moving && move < 1))) request = requestAnimationFrame(animate);
    };
    animate(start);
    return () => cancelAnimationFrame(request);
  }, [nodes, reduced, moveDuration, growDuration]);
  return frames;
}
