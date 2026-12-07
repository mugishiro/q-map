import type { ReactNode } from "react";
import { branchPath } from "./tree-geometry";
import { TREE_LABEL_HEIGHT, TREE_LABEL_WIDTH, type LayoutNode, type TreeRecord } from "./tree-layout";

export type TreeFrame = { x: number; y: number; opacity: number; labelOpacity: number; path?: string };
export type TreeRect = { x: number; y: number; width: number; height: number };
type Props<T extends TreeRecord> = {
  nodes: LayoutNode<T>[]; frames?: ReadonlyMap<string, TreeFrame>; selectedId: string | null; pathIds: ReadonlySet<string>;
  width: number | string; height: number | string; viewBox: string; visibleRect?: TreeRect;
  onSelect?: (id: string) => void; onCollapse?: (id: string) => void;
  onDetails?: (id: string, kind: "later" | "related") => void;
  laterCounts?: Record<string, number>; label?: (node: T) => string;
  collapseLabel?: (node: LayoutNode<T>) => string; laterLabel?: (count: number) => string; relatedLabel?: (count: number) => string;
  variant?: "demo" | "app";
  overview?: boolean;
  children?: ReactNode;
};

export function TreeGraphic<T extends TreeRecord>({ nodes, frames, selectedId, pathIds, width, height, viewBox, visibleRect,
  onSelect, onCollapse, onDetails, laterCounts, label, collapseLabel, laterLabel, relatedLabel, variant = "app", overview = false, children }: Props<T>) {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const point = (node: LayoutNode<T>): TreeFrame => frames?.get(node.id) ?? { x: node.x, y: node.y, opacity: frames ? 0 : 1, labelOpacity: frames ? 0 : 1 };
  const intersects = (left: number, top: number, right: number, bottom: number) => !visibleRect || (
    right >= visibleRect.x && left <= visibleRect.x + visibleRect.width && bottom >= visibleRect.y && top <= visibleRect.y + visibleRect.height);
  const activate = (callback: () => void) => ({
    role: "button", tabIndex: 0, onClick: callback,
    onKeyDown: (event: React.KeyboardEvent<SVGGElement>) => {
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); callback(); }
    },
  });
  return (
    <svg className={`qtree-svg ${variant === "demo" ? "demo-tree" : ""}`} width={width} height={height} viewBox={viewBox} style={{ width, height }}
      aria-hidden={!onSelect || undefined} focusable={onSelect ? undefined : "false"}>
      <g className="qtree-edges">
        {nodes.map((node) => {
          const parent = node.parentId ? byId.get(node.parentId) : undefined;
          if (!parent) return null;
          const from = point(parent), to = point(node);
          if (!intersects(Math.min(from.x, to.x), from.y, Math.max(from.x, to.x), to.y)) return null;
          return <path key={node.id} className={`qtree-edge ${pathIds.has(node.id) ? "path" : "branch"}`}
            data-from={parent.id} data-to={node.id} d={to.path ?? branchPath(from, to)} opacity={to.opacity} vectorEffect="non-scaling-stroke" />;
        })}
      </g>
      <g className="qtree-nodes">
        {nodes.map((node) => {
          const p = point(node);
          if (!intersects(p.x - 40, p.y - 28, p.x + TREE_LABEL_WIDTH + 24, p.y + 28)) return null;
          const selected = selectedId === node.id;
          const text = label?.(node.data) ?? node.data.title ?? node.data.summary ?? node.data.label ?? "";
          const full = node.data.title || node.data.summary || text;
          const badge = (value: string, name: string, callback: () => void, kind: string, y: number) => (
            <g className={`qtree-badge ${kind}`} transform={`translate(-26 ${y})`} {...activate(callback)} aria-label={name}>
              <title>{name}</title><rect x="-11" y="-9" width="22" height="18" rx="4" /><text textAnchor="middle" y="3">{value}</text>
            </g>
          );
          return <g key={node.id} className={`qtree-node ${pathIds.has(node.id) ? "path" : "branch"}${selected ? " active" : ""}`}
            data-node-id={node.id} data-parent-id={node.parentId ?? ""} data-depth={node.depth} transform={`translate(${p.x} ${p.y})`} opacity={p.opacity}
            aria-hidden={p.opacity === 0 ? true : undefined} style={{ pointerEvents: p.opacity < 1 || p.labelOpacity < 1 ? "none" : undefined }}>
            <g className="qtree-hit" {...(onSelect ? activate(() => onSelect(node.id)) : {})} aria-label={onSelect ? full : undefined}
              aria-pressed={onSelect ? selected : undefined} data-testid={onSelect ? "gitk-node" : undefined} data-node-id={node.id} data-x={p.x} data-y={p.y}>
              <title>{full}</title>
              {selected && !overview && <rect className="qtree-current-area" x="-12" y="-26" width={TREE_LABEL_WIDTH + 30} height="52" rx="5" opacity={p.labelOpacity} vectorEffect="non-scaling-stroke" />}
              <rect className="qtree-hit-area" x="-12" y="-26" width={TREE_LABEL_WIDTH + 30} height="52" rx="5" />
              <circle className="qtree-ring" r="7.5" vectorEffect="non-scaling-stroke" />
              {selected ? <path className="qtree-current-mark" d="M-3 0l2 2 4-4" vectorEffect="non-scaling-stroke" />
                : <circle className="qtree-dot" r={pathIds.has(node.id) ? 3.3 : 2.5} />}
              {!overview && <foreignObject x="16" y={-TREE_LABEL_HEIGHT / 2} width={TREE_LABEL_WIDTH} height={TREE_LABEL_HEIGHT} opacity={p.labelOpacity}>
                <div className="qtree-label-box"><span className="qtree-label">{text}</span>
                  {node.collapsed && <span className="qtree-folded-count">+{node.descendantCount}</span>}
                </div>
              </foreignObject>}
            </g>
            {!overview && onCollapse && node.children.length > 0 && <g className="qtree-fold" transform="translate(-26 0)"
              {...activate(() => onCollapse(node.id))} aria-label={collapseLabel?.(node)}>
              <title>{collapseLabel?.(node)}</title><rect x="-9" y="-9" width="18" height="18" rx="4" /><text textAnchor="middle" y="3">{node.collapsed ? "+" : "−"}</text>
            </g>}
            {!overview && onDetails && (laterCounts?.[node.id] ?? 0) > 0 && badge(laterCounts![node.id] > 99 ? "99+" : String(laterCounts![node.id]), laterLabel?.(laterCounts![node.id]) ?? "", () => onDetails(node.id, "later"), "later", 20)}
            {!overview && onDetails && node.relatedIds.length > 0 && badge("↗", relatedLabel?.(node.relatedIds.length) ?? "", () => onDetails(node.id, "related"), "related", -20)}
          </g>;
        })}
      </g>
      {children}
    </svg>
  );
}
