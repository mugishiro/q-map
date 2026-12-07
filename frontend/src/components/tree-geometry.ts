export type Point = { x: number; y: number };
export const TREE_GROW_DURATION = 2000;
export const TREE_MOVE_DURATION = 480;
export const smoothProgress = (value: number) => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const mix = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

// Vertical stems leave the label row clear before the branches fan out.
export function growBranch(start: Point, end: Point, progress: number) {
  const stem = Math.min(32, Math.max(0, end.y - start.y) / 3);
  const a = { x: start.x, y: start.y + stem };
  const b = { x: end.x, y: end.y - stem };
  const middle = (a.y + b.y) / 2;
  const c1 = { x: a.x, y: middle }, c2 = { x: b.x, y: middle };
  if (progress >= 1) return { tip: end, path: `M ${start.x} ${start.y} L ${a.x} ${a.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${b.x} ${b.y} L ${end.x} ${end.y}` };
  const curveLength = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
  let distance = smoothProgress(progress) * (stem * 2 + curveLength);
  let path = `M ${start.x} ${start.y}`;
  if (distance < stem) {
    const tip = mix(start, a, distance / stem);
    return { tip, path: `${path} L ${tip.x} ${tip.y}` };
  }
  path += ` L ${a.x} ${a.y}`;
  distance -= stem;
  if (distance < curveLength) {
    const t = distance / curveLength;
    const p = mix(a, c1, t), q = mix(c1, c2, t), r = mix(c2, b, t);
    const s = mix(p, q, t), u = mix(q, r, t), tip = mix(s, u, t);
    return { tip, path: `${path} C ${p.x} ${p.y}, ${s.x} ${s.y}, ${tip.x} ${tip.y}` };
  }
  path += ` C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${b.x} ${b.y}`;
  const tip = stem ? mix(b, end, Math.min(1, (distance - curveLength) / stem)) : end;
  return { tip, path: `${path} L ${tip.x} ${tip.y}` };
}
export const branchPath = (start: Point, end: Point) => growBranch(start, end, 1).path;
