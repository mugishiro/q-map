import { useEffect, useMemo, useState } from "react";
import { BRANCH_DURATION, DEMO_FADE_DURATION, DEMO_INTERVAL, chooseDemoPattern, createDemoGraph, growBranch, smoothProgress } from "./login-demo-graph";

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
  const [pattern, setPattern] = useState(initialPattern);
  const graph = useMemo(() => createDemoGraph(pattern), [pattern]);
  const [elapsed, setElapsed] = useState(0);
  const [fading, setFading] = useState(false);
  const [visible, setVisible] = useState(() => !document.hidden);
  const [reducedMotion, setReducedMotion] = useState(() =>
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
  );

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
    const duration = Math.max(...graph.map((node) => node.delay)) + BRANCH_DURATION;
    let request: number;
    const animate = (now: number) => {
      const time = Math.min(now - start, duration);
      setElapsed(time);
      if (time < duration) request = requestAnimationFrame(animate);
    };
    request = requestAnimationFrame(animate);
    // Hold the completed drawing without requesting animation frames, then fade to the next.
    const fadeTimer = window.setTimeout(() => setFading(true), DEMO_INTERVAL - DEMO_FADE_DURATION);
    const nextTimer = window.setTimeout(() => {
      setElapsed(0);
      setFading(false);
      setPattern((current) => chooseDemoPattern(current));
    }, DEMO_INTERVAL);
    return () => {
      cancelAnimationFrame(request);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(nextTimer);
    };
  }, [graph, reducedMotion, visible]);

  const frame: Array<{ x: number; y: number; path?: string; opacity: number }> = [];
  for (const node of graph) {
    if (node.parent < 0) {
      frame.push({ x: node.x, y: node.y, opacity: 1 });
      continue;
    }
    const progress = reducedMotion ? 1 : Math.max(0, Math.min(1, (elapsed - node.delay) / BRANCH_DURATION));
    const branch = growBranch(frame[node.parent], node, progress);
    frame.push({ ...branch.tip, path: branch.path, opacity: Math.min(progress * 5, 1) });
  }

  return (
    <div className={`login-demo-body${fading && !reducedMotion ? " fading" : ""}`} data-pattern={pattern}>
      <div className="login-demo-map">
        <div className="demo-map-grid" />
        <svg className="demo-tree" viewBox="0 0 352 352" aria-hidden="true" focusable="false">
          <g>
            {graph.map((node, index) => node.parent >= 0 && (
              <path
                key={node.id}
                className={`demo-tree-edge${node.branch ? " branch" : ""}`}
                data-from={graph[node.parent].id}
                data-to={node.id}
                d={frame[index].path}
                opacity={frame[index].opacity}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </g>
          <g>
            {graph.map((node, index) => (
              <g key={node.id} className={`demo-tree-node${node.branch ? " branch" : ""}`}
                data-node-id={node.id} opacity={frame[index].opacity}>
                <circle className="demo-tree-node-ring" cx={frame[index].x} cy={frame[index].y} r="7.5" vectorEffect="non-scaling-stroke" />
                <circle className="demo-tree-node-dot" cx={frame[index].x} cy={frame[index].y} r="2.5" />
              </g>
            ))}
          </g>
        </svg>
      </div>
      <div className="login-demo-chat">
        {graph.slice(0, 7).map((node, index) => {
          const progress = reducedMotion ? 1 : smoothProgress((elapsed - node.delay) / 650);
          return (
            <div key={node.id} className={`demo-bubble ${index % 2 === 0 ? "demo-bubble-user" : "demo-bubble-bot"}`}
              style={{ opacity: progress, transform: `translateY(${(1 - progress) * 8}px)` }}>
              <span className="demo-message-lines"><span /><span /><span /></span>
            </div>
          );
        })}
        <div className="demo-input"><span className="demo-input-line" /></div>
      </div>
    </div>
  );
}
