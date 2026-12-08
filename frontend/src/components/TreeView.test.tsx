import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import TreeView from "./TreeView";
import { Node } from "../types";
import { branchPath } from "./tree-geometry";
import { layoutTree } from "./tree-layout";

const make = (id: string, parentId: string | null, title = id, date = id): Node => ({ id, parentId, title, label: id, summary: title, topicId: "topic", type: "chat", createdAt: date, updatedAt: date, messages: [] });
const records = [make("root", null, "Root", "0"), make("a", "root", "First branch", "1"), make("b", "root", "Second branch", "2"), make("c", "a", "Deeper question", "3")];
const node = (title: string) => screen.getByRole("button", { name: title });

describe("readable conversation tree", () => {
  it("uses depth rows and separates the full subtrees", () => {
    render(<TreeView nodes={records} selectedNodeId="c" onSelect={() => {}} />);
    expect(node("First branch")).toHaveAttribute("data-y", node("Second branch").getAttribute("data-y"));
    expect(Number(node("Root").getAttribute("data-y"))).toBeLessThan(Number(node("First branch").getAttribute("data-y")));
    expect(Number(node("Deeper question").getAttribute("data-x"))).toBeLessThan(Number(node("Second branch").getAttribute("data-x")));
  });
  it("uses the same curves and labels as the landing illustration", () => {
    const { container } = render(<TreeView nodes={records} selectedNodeId="c" onSelect={() => {}} />);
    const layout = layoutTree(records);
    for (const edge of container.querySelectorAll<SVGPathElement>(".qtree-edge")) {
      expect(edge.getAttribute("d")).toBe(branchPath(layout.byId.get(edge.dataset.from!)!, layout.byId.get(edge.dataset.to!)!));
    }
    expect(container.querySelector('.qtree-node[data-node-id="a"] .qtree-label')).toHaveTextContent("First branch");
    expect(container.querySelectorAll(".qtree-label")).toHaveLength(records.length);
  });
  it("preserves selection and supports keyboard activation", async () => {
    const onSelect = vi.fn();
    render(<TreeView nodes={records} selectedNodeId="c" onSelect={onSelect} />);
    expect(node("Deeper question")).toHaveAttribute("aria-pressed", "true");
    const user = userEvent.setup();
    await user.click(node("Second branch"));
    expect(onSelect).toHaveBeenCalledWith("b");
    node("First branch").focus(); await user.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledWith("a");
  });
  it("folds a branch and can expand it again", async () => {
    render(<TreeView nodes={records} selectedNodeId="root" onSelect={() => {}} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "枝をたたむ（1件）" }));
    expect(screen.queryByRole("button", { name: "Deeper question" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "枝を開く（1件）" }));
    expect(await screen.findByRole("button", { name: "Deeper question" })).toBeInTheDocument();
  });
  it("searches the independent chronological list and selects hidden descendants", async () => {
    const onSelect = vi.fn();
    render(<TreeView nodes={records} selectedNodeId="root" onSelect={onSelect} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "ノード一覧を切り替える" }));
    await user.type(screen.getByRole("textbox", { name: "会話を探す" }), "Deeper");
    const list = document.querySelector(".qtree-list")!;
    expect(list.querySelectorAll("button")).toHaveLength(1);
    await user.click(list.querySelector("button")!);
    expect(onSelect).toHaveBeenCalledWith("c");
  });
  it("folds an active branch without navigating away on mobile, and can reveal the selection", async () => {
    const onSelect = vi.fn();
    render(<TreeView nodes={records} selectedNodeId="c" onSelect={onSelect} isMobile />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "枝をたたむ（3件）" }));
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Deeper question" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "選択中の会話へ" }));
    expect(await screen.findByRole("button", { name: "Deeper question" })).toBeInTheDocument();
  });
  it("opens saved questions without mixing them into the branch geometry", async () => {
    const onSelect = vi.fn(), onPrefill = vi.fn();
    render(<TreeView nodes={records} selectedNodeId="root" onSelect={onSelect} onPrefill={onPrefill}
      laterCounts={{ a: 1 }} laterItemsByParent={{ a: [{ id: "later", text: "Ask this later", createdAt: "4" }] }} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "後で聞く 1 件" }));
    await user.click(screen.getByRole("button", { name: "Ask this later" }));
    expect(onSelect).toHaveBeenCalledWith("later"); expect(onPrefill).toHaveBeenCalledWith("Ask this later");
  });
  it("closes the saved-question popup when a different conversation is selected", async () => {
    const props = { nodes: records, onSelect: vi.fn(), laterCounts: { a: 1 }, laterItemsByParent: { a: [{ id: "later", text: "Saved on the first branch", createdAt: "4" }] } };
    const { rerender } = render(<TreeView {...props} selectedNodeId="a" />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "後で聞く 1 件" }));
    expect(screen.getByRole("dialog", { name: "後で聞く" })).toBeInTheDocument();
    rerender(<TreeView {...props} selectedNodeId="b" />);
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "後で聞く" })).not.toBeInTheDocument());
  });
  it("draws one primary parent and exposes other parents as navigable references", async () => {
    const onSelect = vi.fn();
    const nodes = [...records, { ...make("merge", "a", "Merged", "4"), parentIds: ["a", "b"] }];
    const { container } = render(<TreeView nodes={nodes} selectedNodeId="merge" onSelect={onSelect} />);
    expect(container.querySelectorAll('[data-to="merge"]')).toHaveLength(1);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "関連する会話 1件" }));
    const dialog = screen.getByRole("dialog", { name: "関連する会話" });
    await user.click(dialog.querySelector('button:not([aria-label])')!);
    expect(onSelect).toHaveBeenCalledWith("b");
  });
  it("keeps zoom and overview controls available on mobile", async () => {
    render(<TreeView nodes={records} selectedNodeId="c" onSelect={() => {}} isMobile />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "縮小" }));
    await waitFor(() => expect(screen.getByText("80%")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: "全体" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "選択中の会話へ" })).toBeInTheDocument();
  });
});
