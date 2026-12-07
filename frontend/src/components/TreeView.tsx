import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Node } from "../types";
import { useI18n } from "../i18n";
import { layoutTree, treeAncestors, TREE_LABEL_WIDTH } from "./tree-layout";
import { TreeGraphic, type TreeRect } from "./TreeGraphic";
import { useReducedMotion, useTreeMotion } from "./useTreeMotion";
import { useMapNavigation } from "./useMapNavigation";

type LaterItem = { id: string; text: string; label?: string; parentLabel?: string; createdAt: string };
type Props = {
  nodes: Node[]; selectedNodeId: string | null; onSelect: (nodeId: string) => void; mainRef?: string;
  onPrefill?: (text: string) => void; laterCounts?: Record<string, number>;
  laterItemsByParent?: Record<string, LaterItem[]>; isMobile?: boolean;
};

export const TreeView = ({ nodes, selectedNodeId, onSelect, mainRef, onPrefill, laterCounts, laterItemsByParent, isMobile = false }: Props) => {
  const { t } = useI18n();
  const reduced = useReducedMotion();
  const viewportRef = useRef<HTMLDivElement>(null);
  const dragging = useMapNavigation(viewportRef);
  const navigationHelpId = useId();
  const focused = useRef(false);
  const focusRequested = useRef(false);
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  const [listOpen, setListOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [zoom, setZoom] = useState(1);
  const [viewport, setViewport] = useState({ x: 0, y: 0, width: 640, height: 520 });
  const [details, setDetails] = useState<{ id: string; kind: "later" | "related" } | null>(null);
  const layout = useMemo(() => layoutTree(nodes, { collapsed, mainRef }), [nodes, collapsed, mainRef]);
  const frames = useTreeMotion(layout.nodes, reduced);
  const pathIds = useMemo(() => new Set(treeAncestors(layout.parents, selectedNodeId)), [layout.parents, selectedNodeId]);
  const labels = useMemo(() => nodes.slice().sort((a, b) => (a.createdAt ?? "").localeCompare(b.createdAt ?? "") || a.id.localeCompare(b.id)), [nodes]);

  useEffect(() => {
    const ancestors = treeAncestors(layout.parents, selectedNodeId).slice(0, -1);
    setCollapsed((current) => {
      if (!ancestors.some((id) => current.has(id))) return current;
      const next = new Set(current); ancestors.forEach((id) => next.delete(id)); return next;
    });
  }, [nodes, selectedNodeId]);

  const measure = useCallback(() => {
    const element = viewportRef.current;
    if (!element) return;
    setViewport({ x: element.scrollLeft, y: element.scrollTop, width: element.clientWidth || 640, height: element.clientHeight || 520 });
  }, []);
  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;
    measure();
    element.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(element);
    return () => { element.removeEventListener("scroll", measure); window.removeEventListener("resize", measure); observer?.disconnect(); };
  }, [measure]);

  const focusNode = useCallback((always = false, scale = zoom) => {
    const element = viewportRef.current;
    const visibleSelection = treeAncestors(layout.parents, selectedNodeId).reverse().find((id) => layout.byId.has(id));
    const node = visibleSelection ? layout.byId.get(visibleSelection) : undefined;
    if (!element || !node) return;
    const width = element.clientWidth || 640, height = element.clientHeight || 520;
    const left = node.x * scale - 40, right = (node.x + TREE_LABEL_WIDTH + 30) * scale;
    const top = node.y * scale - 32, bottom = node.y * scale + 32;
    if (always || left < element.scrollLeft || right > element.scrollLeft + width || top < element.scrollTop || bottom > element.scrollTop + height) {
      const far = Math.abs(node.x * scale - element.scrollLeft) > width * 3 || Math.abs(node.y * scale - element.scrollTop) > height * 3;
      element.scrollTo?.({ left: Math.max(0, node.x * scale - width * 0.35), top: Math.max(0, node.y * scale - height * 0.4), behavior: reduced || !focused.current || far ? "instant" : "smooth" });
    }
    focused.current = true;
  }, [layout.byId, selectedNodeId, zoom, reduced]);
  useEffect(() => { focusNode(focusRequested.current); focusRequested.current = false; }, [focusNode, isMobile]);

  const setScale = (next: number) => {
    const element = viewportRef.current;
    const scale = Math.max(0.000001, Math.min(2, next));
    const centerX = (viewport.x + viewport.width / 2) / zoom;
    const centerY = (viewport.y + viewport.height / 2) / zoom;
    setZoom(scale);
    requestAnimationFrame(() => element?.scrollTo?.({ left: Math.max(0, centerX * scale - viewport.width / 2), top: Math.max(0, centerY * scale - viewport.height / 2), behavior: "instant" }));
  };
  const fold = (id: string) => {
    setCollapsed((current) => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  };
  const revealSelected = () => {
    focusRequested.current = true;
    setZoom(1);
    setCollapsed((current) => {
      const next = new Set(current);
      treeAncestors(layout.parents, selectedNodeId).slice(0, -1).forEach((id) => next.delete(id));
      return next;
    });
  };
  const rect: TreeRect | undefined = layout.nodes.length > 200 ? {
    x: viewport.x / zoom - 200, y: viewport.y / zoom - 160, width: viewport.width / zoom + 400, height: viewport.height / zoom + 320,
  } : undefined;
  const relatedNode = details?.kind === "related" ? layout.byId.get(details.id) : null;
  const detailItems = details?.kind === "later" ? laterItemsByParent?.[details.id] ?? []
    : nodes.filter((node) => relatedNode?.relatedIds.includes(node.id)).map((node) => ({ id: node.id, text: node.title || node.summary, createdAt: node.createdAt }));

  return <div className="qtree-panel">
    <div className="qtree-toolbar" hidden={!nodes.length}>
      <div className="qtree-zoom">
        <button type="button" onClick={() => setScale(zoom / 1.25)} aria-label={t("tree.zoomOut")} title={t("tree.zoomOut")}>−</button>
        <span>{zoom < 0.01 ? (zoom * 100).toFixed(2) : Math.round(zoom * 100)}%</span>
        <button type="button" onClick={() => setScale(zoom * 1.25)} aria-label={t("tree.zoomIn")} title={t("tree.zoomIn")}>＋</button>
        <button type="button" onClick={() => setScale(Math.min(viewport.width / layout.width, viewport.height / layout.height, 1))}>{t("tree.fit")}</button>
        <button type="button" onClick={revealSelected} disabled={!selectedNodeId}>{t("tree.selected")}</button>
      </div>
      <button type="button" onClick={() => setListOpen((open) => !open)} aria-label={t("tree.listToggle")} aria-pressed={listOpen}>{t("tree.list")}</button>
    </div>
    <div className="qtree-workspace">
      <div className={`qtree-viewport${dragging ? " dragging" : ""}`} ref={viewportRef} role="region" tabIndex={0} aria-label={t("drawer.tree")} aria-describedby={nodes.length ? navigationHelpId : undefined}>
        {!nodes.length ? <div className="qtree-empty">{t("tree.empty")}</div> :
          <div className="qtree-stage" style={{ width: layout.width * zoom, height: layout.height * zoom }}>
            <TreeGraphic nodes={layout.nodes} frames={frames} selectedId={selectedNodeId} pathIds={pathIds}
              width={layout.width * zoom} height={layout.height * zoom} viewBox={`0 0 ${layout.width} ${layout.height}`} visibleRect={rect}
              overview={zoom < 0.4}
              onSelect={onSelect} onCollapse={fold} laterCounts={laterCounts} onDetails={(id, kind) => setDetails({ id, kind })}
              label={(node) => node.title || node.summary || t("node.noTitle")}
              collapseLabel={(node) => t(node.collapsed ? "tree.expand" : "tree.collapse", { count: node.descendantCount })}
              laterLabel={(count) => `${t("later.label")} ${t("later.count", { count })}`} relatedLabel={(count) => t("tree.related", { count })} />
          </div>}
      </div>
      {listOpen && <div className="qtree-list">
        <input className="input" placeholder={t("tree.search")} aria-label={t("tree.search")} value={search} onChange={(event) => setSearch(event.target.value)} />
        {labels.filter((node) => `${node.title} ${node.summary}`.toLocaleLowerCase().includes(search.toLocaleLowerCase())).map((node) =>
          <button type="button" key={node.id} className={node.id === selectedNodeId ? "active" : ""} onClick={() => { onSelect(node.id); if (isMobile) setListOpen(false); }}>{node.title || node.summary || t("node.noTitle")}</button>)}
      </div>}
    </div>
    {nodes.length > 0 && <p className="qtree-navigation" id={navigationHelpId}>{t(isMobile ? "tree.navigationTouch" : "tree.navigation")}</p>}
    {details && <div className="qtree-details" role="dialog" aria-label={t(details.kind === "later" ? "later.label" : "tree.relatedTitle")}>
      <div className="qtree-details-header"><strong>{t(details.kind === "later" ? "later.label" : "tree.relatedTitle")}</strong><button type="button" onClick={() => setDetails(null)} aria-label={t("menu.close")}>×</button></div>
      {detailItems.map((item) => <button type="button" key={item.id} onClick={() => {
        onSelect(item.id); if (details.kind === "later") onPrefill?.(item.text); setDetails(null);
      }}>{item.text || t("node.noTitle")}</button>)}
    </div>}
  </div>;
};
export default TreeView;
