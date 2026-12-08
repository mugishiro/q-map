import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "../i18n";
import { DEMO_FADE_DURATION, chooseDemoPattern, createDemoGraph, growBranch, smoothProgress } from "./login-demo-graph";
import { createDemoStory, DEMO_EXAMPLE_COUNT, storyFrame } from "./login-demo-story";
import { TreeGraphic, type TreeFrame } from "./TreeGraphic";
import { TREE_LABEL_WIDTH, TREE_PADDING, type LayoutNode, type TreeRecord } from "./tree-layout";

const PATTERN_KEY = "qmap_login_demo_pattern";

function initialPattern() {
  try {
    const stored = sessionStorage.getItem(PATTERN_KEY);
    const previous = stored === null ? null : Number(stored);
    return chooseDemoPattern(previous !== null && Number.isInteger(previous) ? previous : null);
  } catch {
    return chooseDemoPattern(null);
  }
}

export function LoginTreeDemo() {
  const { language } = useI18n();
  const [pattern, setPattern] = useState(initialPattern);
  const [example, setExample] = useState(0);
  const graph = useMemo(() => createDemoGraph(pattern), [pattern]);
  const story = useMemo(() => createDemoStory(graph, language, example), [graph, language, example]);
  const [elapsed, setElapsed] = useState(0);
  const [fading, setFading] = useState(false);
  const [visible, setVisible] = useState(() => !document.hidden);
  const [reducedMotion, setReducedMotion] = useState(() =>
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
  );
  const historyRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const { phase, progress, selected, path } = storyFrame(story, reducedMotion ? story.duration : elapsed);
  const selectedPath = new Set(path);

  useEffect(() => {
    const update = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  useEffect(() => {
    try { sessionStorage.setItem(PATTERN_KEY, String(pattern)); } catch { /* Storage is optional. */ }
  }, [pattern]);

  useEffect(() => {
    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!media) return;
    const update = () => setReducedMotion(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (reducedMotion || !visible) return;
    setElapsed(0);
    setFading(false);
    const start = performance.now();
    let request: number;
    let holdTimer: number;
    const animate = (now: number) => {
      const time = Math.min(now - start, story.duration);
      setElapsed(time);
      if (time >= story.duration) return;
      const { phase: current } = storyFrame(story, time);
      if (current.kind === "read") {
        // Leave time to read, without running an animation loop during the pause.
        holdTimer = window.setTimeout(() => { request = requestAnimationFrame(animate); }, current.end - time);
      } else {
        request = requestAnimationFrame(animate);
      }
    };
    request = requestAnimationFrame(animate);
    const fadeTimer = window.setTimeout(() => setFading(true), story.duration);
    const nextTimer = window.setTimeout(() => {
      setElapsed(0);
      setFading(false);
      setPattern((current) => chooseDemoPattern(current));
      setExample((current) => (current + 1) % DEMO_EXAMPLE_COUNT);
    }, story.duration + DEMO_FADE_DURATION);
    return () => {
      cancelAnimationFrame(request);
      window.clearTimeout(holdTimer);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(nextTimer);
    };
  }, [story, reducedMotion, visible]);

  useEffect(() => {
    const history = historyRef.current;
    history?.scrollTo?.({ top: history.scrollHeight, behavior: reducedMotion ? "instant" : "smooth" });
  }, [selected, phase.kind, pattern, reducedMotion]);

  useEffect(() => {
    const history = historyRef.current;
    if (!history || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      history.scrollTo?.({ top: history.scrollHeight, behavior: "instant" });
    });
    observer.observe(history);
    return () => observer.disconnect();
  }, []);

  const frame: Array<TreeFrame> = [];
  for (const [index, node] of graph.entries()) {
    if (node.parent < 0) {
      frame.push({ x: node.x, y: node.y, opacity: 1, labelOpacity: 1 });
      continue;
    }
    const growth = reducedMotion ? 1 : index > phase.created ? 0
      : phase.kind === "grow" && index === phase.node ? progress : 1;
    const branch = growBranch(frame[node.parent], node, growth);
    frame.push({ ...branch.tip, path: branch.path, opacity: Math.min(growth * 5, 1), labelOpacity: growth === 1 ? 1 : 0 });
  }
  const drawing: LayoutNode<TreeRecord>[] = graph.map((node, index) => ({
    ...node, data: { id: node.id, title: story.exchanges[index].question, label: story.exchanges[index].label },
    parentId: node.parent < 0 ? null : graph[node.parent].id, relatedIds: [], collapsed: false,
  }));
  const drawingFrames = new Map(graph.map((node, index) => [node.id, frame[index]]));
  const graphWidth = Math.max(...graph.map((node) => node.x)) + TREE_LABEL_WIDTH + TREE_PADDING;
  const graphHeight = Math.max(...graph.map((node) => node.y)) + TREE_PADDING;
  const demoScale = 0.8;
  const activeId = graph[selected].id;
  useEffect(() => {
    const element = mapRef.current;
    if (!element) return;
    const follow = () => {
      const width = element.clientWidth / demoScale, height = element.clientHeight / demoScale;
      let context = path.map((index) => graph[index]);
      while (context.length > 1 && (Math.max(...context.map((node) => node.x)) - Math.min(...context.map((node) => node.x)) + TREE_LABEL_WIDTH + 40 > width
        || context[context.length - 1].y - context[0].y + 60 > height)) context = context.slice(1);
      const created = graph.filter((_, index) => reducedMotion || index <= phase.created);
      const textWidth = (index: number) => [...story.exchanges[index].label].reduce((sum, char) => sum + (/[^\x00-\x7F]/.test(char) ? 12 : 8), 0);
      const allLeft = Math.min(...created.map((node) => node.x)) - 16;
      const allRight = Math.max(...created.map((node) => node.x + 16 + Math.min(TREE_LABEL_WIDTH, textWidth(graph.indexOf(node))))) + 16;
      const showAllColumns = allRight - allLeft <= width;
      const left = showAllColumns ? allLeft : Math.min(...context.map((node) => node.x)) - 32;
      const right = showAllColumns ? allRight : Math.max(...context.map((node) => node.x)) + TREE_LABEL_WIDTH + 24;
      const top = context[0].y - 32;
      const bottom = context[context.length - 1].y + 32;
      element.scrollTo?.({ left: Math.max(0, ((left + right) / 2 - width / 2) * demoScale), top: Math.max(0, ((top + bottom) / 2 - height / 2) * demoScale), behavior: reducedMotion ? "instant" : "smooth" });
    };
    follow();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(follow);
    observer?.observe(element);
    return () => observer?.disconnect();
  }, [activeId, pattern, reducedMotion]);
  const typing = phase.kind === "type" && !reducedMotion;
  const draft = typing ? story.exchanges[phase.node].question.slice(0, Math.ceil(progress * story.exchanges[phase.node].question.length)) : "";
  const pointerProgress = smoothProgress(Math.min(1, progress / 0.65));
  const pointer = {
    x: graph[phase.from].x + (graph[phase.node].x - graph[phase.from].x) * pointerProgress + 5,
    y: graph[phase.from].y + (graph[phase.node].y - graph[phase.from].y) * pointerProgress + 5,
  };

  return (
    <div className={`login-demo-body${fading && !reducedMotion ? " fading" : ""}`}
      data-pattern={pattern} data-example={example} data-selected-node={graph[selected].id} data-phase={phase.kind}
      data-cycle-duration={story.duration + DEMO_FADE_DURATION}>
      <div className="login-demo-map" ref={mapRef}>
        <TreeGraphic nodes={drawing} frames={drawingFrames} selectedId={activeId} pathIds={new Set([...selectedPath].map((index) => graph[index].id))}
          width={graphWidth * demoScale} height={graphHeight * demoScale} viewBox={`0 0 ${graphWidth} ${graphHeight}`}
          variant="demo" label={(node) => node.label ?? ""}>
          {phase.kind === "select" && !reducedMotion && (
            <path className="demo-pointer" transform={`translate(${pointer.x} ${pointer.y})`}
              d="M 0 0 L 0 17 L 4.5 12.5 L 8 19 L 11 17.5 L 7.5 11 L 14 11 Z" />
          )}
        </TreeGraphic>
      </div>
      <div className="login-demo-chat">
        <div className="demo-chat-path">
          <span className="demo-path-dot" />
          {path.slice(-2).map((index, position) => (
            <span key={graph[index].id}>{position > 0 && <span className="demo-path-divider"> / </span>}{story.exchanges[index].label}</span>
          ))}
        </div>
        <div className="demo-chat-history" ref={historyRef}>
          {path.map((index) => {
            const exchange = story.exchanges[index];
            const current = selected === index;
            const answering = current && phase.kind === "answer" && !reducedMotion;
            const growing = current && phase.kind === "grow" && !reducedMotion;
            const entryProgress = growing ? smoothProgress(Math.min(1, progress * 5)) : 1;
            return (
              <div className="demo-exchange" key={`${pattern}-${graph[index].id}`} data-node-id={graph[index].id}>
                <div className="demo-bubble demo-bubble-user" data-role="user"
                  style={{ opacity: entryProgress, transform: `translateY(${(1 - entryProgress) * 5}px)` }}>{exchange.question}</div>
                {!growing && <div className="demo-bubble demo-bubble-bot" data-role="assistant"
                  style={{ opacity: answering ? smoothProgress(progress) : 1 }}>{exchange.answer}</div>}
              </div>
            );
          })}
        </div>
        <div className={`demo-input${typing ? " typing" : ""}`}>
          <span className="demo-input-text">{draft || (language === "ja" ? "続きを聞く" : "Ask a follow-up")}{typing && <span className="demo-caret" />}</span>
          <svg className="demo-send" width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}
