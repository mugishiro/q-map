import type { CSSProperties } from "react";

type DemoNode = {
  id: string;
  x: number;
  y: number;
  parent?: string;
  branch?: boolean;
  delay: number;
};

const nodes: DemoNode[] = [
  { id: "root", x: 88, y: 40, delay: 0 },
  { id: "main-1", x: 88, y: 96, parent: "root", delay: 700 },
  { id: "main-2", x: 88, y: 160, parent: "main-1", delay: 1500 },
  { id: "branch-1", x: 176, y: 128, parent: "main-1", branch: true, delay: 2400 },
  { id: "main-3", x: 88, y: 224, parent: "main-2", delay: 3200 },
  { id: "branch-2", x: 176, y: 192, parent: "main-2", branch: true, delay: 4000 },
  { id: "branch-3", x: 176, y: 256, parent: "main-3", branch: true, delay: 4800 },
];

const nodeById = new Map(nodes.map((node) => [node.id, node]));
const timing = (delay: number) => ({ "--demo-delay": `${delay}ms` } as CSSProperties);

export function LoginTreeDemo() {
  return (
    <svg className="demo-tree" viewBox="0 0 280 300" aria-hidden="true" focusable="false">
      <g>
        {nodes.filter((node) => node.parent).map((node) => {
          const parent = nodeById.get(node.parent!)!;
          return (
            <line
              key={node.id}
              className={`demo-tree-edge${node.branch ? " branch" : ""}`}
              data-from={parent.id}
              data-to={node.id}
              x1={parent.x}
              y1={parent.y}
              x2={node.x}
              y2={node.y}
              vectorEffect="non-scaling-stroke"
              style={timing(node.delay)}
            />
          );
        })}
      </g>
      <g>
        {nodes.map((node) => (
          <g
            key={node.id}
            className={`demo-tree-node${node.branch ? " branch" : ""}`}
            data-node-id={node.id}
            style={timing(node.delay)}
          >
            <circle className="demo-tree-node-ring" cx={node.x} cy={node.y} r="8" vectorEffect="non-scaling-stroke" />
            <circle className="demo-tree-node-dot" cx={node.x} cy={node.y} r="3" />
          </g>
        ))}
      </g>
    </svg>
  );
}
