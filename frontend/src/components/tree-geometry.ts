export type Point = { x: number; y: number };

export function branchControls(start: Point, end: Point): [Point, Point] {
  const halfway = (start.y + end.y) / 2;
  return [{ x: start.x, y: halfway }, { x: end.x, y: halfway }];
}

export function branchPath(start: Point, end: Point): string {
  const [a, b] = branchControls(start, end);
  return `M ${start.x} ${start.y} C ${a.x} ${a.y}, ${b.x} ${b.y}, ${end.x} ${end.y}`;
}
