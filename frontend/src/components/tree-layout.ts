export type TreeRecord = {
  id: string;
  parentId?: string | null;
  parentIds?: string[];
  createdAt?: string;
  label?: string;
  title?: string;
  summary?: string;
};
export type TreeLayoutOptions = { collapsed?: ReadonlySet<string>; mirror?: boolean; mainRef?: string };
export const TREE_COLUMN_GAP = 192;
export const TREE_LEVEL_GAP = 104;
export const TREE_PADDING = 40;
export const TREE_LABEL_WIDTH = 120;
export const TREE_LABEL_HEIGHT = 48;
export type LayoutNode<T extends TreeRecord = TreeRecord> = {
  id: string; data: T; parentId: string | null; relatedIds: string[];
  x: number; y: number; depth: number; children: string[]; descendantCount: number; collapsed: boolean;
};
export type TreeLayout<T extends TreeRecord = TreeRecord> = {
  nodes: LayoutNode<T>[]; byId: Map<string, LayoutNode<T>>; parents: Map<string, string | null>; width: number; height: number;
};

export function treeAncestors(parents: ReadonlyMap<string, string | null>, id: string | null): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  while (id && parents.has(id) && !seen.has(id)) {
    seen.add(id); result.push(id); id = parents.get(id) ?? null;
  }
  return result.reverse();
}

// Each subtree owns consecutive leaf columns. Edges only join adjacent depth rows.
// Iterative traversals also support very deep conversations without a call-stack limit.
export function layoutTree<T extends TreeRecord>(records: readonly T[], options: TreeLayoutOptions = {}): TreeLayout<T> {
  const data = new Map(records.map((node) => [node.id, node]));
  const ordered = [...data.values()].sort((a, b) =>
    (a.createdAt ?? "").localeCompare(b.createdAt ?? "") || a.id.localeCompare(b.id));
  const parents = new Map<string, string | null>();
  const related = new Map<string, string[]>();
  for (const node of ordered) {
    const ids = [...new Set(node.parentIds?.length ? node.parentIds : node.parentId ? [node.parentId] : [])];
    parents.set(node.id, ids[0] && ids[0] !== node.id && data.has(ids[0]) ? ids[0] : null);
    related.set(node.id, ids.slice(1).filter((id) => id !== node.id && data.has(id)));
  }
  // Malformed cyclic links become explicit references, rather than hiding nodes or looping.
  const done = new Set<string>();
  for (const node of ordered) {
    const chain = new Set<string>();
    let current: string | null = node.id;
    while (current && !done.has(current)) {
      if (chain.has(current)) {
        const parent = parents.get(current);
        if (parent) related.get(current)!.push(parent);
        parents.set(current, null);
        break;
      }
      chain.add(current); current = parents.get(current) ?? null;
    }
    chain.forEach((id) => done.add(id));
  }
  const children = new Map(ordered.map((node) => [node.id, [] as string[]]));
  const roots: string[] = [];
  for (const node of ordered) {
    const parent = parents.get(node.id);
    if (parent) children.get(parent)!.push(node.id); else roots.push(node.id);
  }
  if (options.mainRef) roots.sort((a, b) => {
    const isMain = (id: string) => id === options.mainRef || data.get(id)?.label === options.mainRef;
    return Number(isMain(b)) - Number(isMain(a));
  });
  const all: Array<{ id: string; depth: number }> = [];
  const stack = roots.slice().reverse().map((id) => ({ id, depth: 0 }));
  while (stack.length) {
    const entry = stack.pop()!; all.push(entry);
    const childIds = children.get(entry.id)!;
    for (let index = childIds.length - 1; index >= 0; index--) stack.push({ id: childIds[index], depth: entry.depth + 1 });
  }
  const descendants = new Map<string, number>();
  for (let index = all.length - 1; index >= 0; index--) {
    const { id } = all[index];
    descendants.set(id, children.get(id)!.reduce((sum, child) => sum + 1 + descendants.get(child)!, 0));
  }
  const visible: typeof all = [];
  let hiddenBelow = Infinity;
  for (const entry of all) {
    if (entry.depth > hiddenBelow) continue;
    hiddenBelow = options.collapsed?.has(entry.id) ? entry.depth : Infinity;
    visible.push(entry);
  }
  const xById = new Map<string, number>();
  let leaves = 0;
  for (const { id } of visible) {
    if (!children.get(id)!.length || options.collapsed?.has(id)) xById.set(id, TREE_PADDING + leaves++ * TREE_COLUMN_GAP);
  }
  for (let index = visible.length - 1; index >= 0; index--) {
    const { id } = visible[index];
    if (xById.has(id)) continue;
    const childIds = children.get(id)!;
    xById.set(id, (xById.get(childIds[0])! + xById.get(childIds[childIds.length - 1])!) / 2);
  }
  const span = Math.max(0, leaves - 1) * TREE_COLUMN_GAP;
  const nodes = visible.map(({ id, depth }): LayoutNode<T> => ({
    id, data: data.get(id)!, parentId: parents.get(id)!, relatedIds: related.get(id)!,
    x: options.mirror ? TREE_PADDING * 2 + span - xById.get(id)! : xById.get(id)!,
    y: TREE_PADDING + depth * TREE_LEVEL_GAP, depth, children: children.get(id)!,
    descendantCount: descendants.get(id)!, collapsed: Boolean(options.collapsed?.has(id)),
  }));
  return {
    nodes, byId: new Map(nodes.map((node) => [node.id, node])), parents,
    width: TREE_PADDING * 2 + span + TREE_LABEL_WIDTH + 20,
    height: TREE_PADDING * 2 + nodes.reduce((depth, node) => Math.max(depth, node.depth), 0) * TREE_LEVEL_GAP,
  };
}
