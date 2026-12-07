import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import TreeView from "./TreeView";
import type { Node } from "../types";

const records: Node[] = [{ id: "root", parentId: null, topicId: "topic", title: "Root question", summary: "", label: "A1", type: "chat", createdAt: "0", updatedAt: "0", messages: [] }];
const setup = () => {
  const onSelect = vi.fn();
  render(<TreeView nodes={records} selectedNodeId="root" onSelect={onSelect} />);
  const viewport = screen.getByRole("region", { name: "ツリー" });
  Object.defineProperties(viewport, {
    clientWidth: { value: 200 }, clientHeight: { value: 200 },
    scrollWidth: { value: 1000 }, scrollHeight: { value: 1200 },
    scrollLeft: { value: 100, writable: true }, scrollTop: { value: 200, writable: true },
  });
  const scrollBy = vi.fn(({ left = 0, top = 0 }) => { viewport.scrollLeft += left; viewport.scrollTop += top; });
  Object.defineProperty(viewport, "scrollBy", { value: scrollBy });
  return { viewport, onSelect, scrollBy, node: screen.getByRole("button", { name: "Root question" }) };
};
const pointer = (target: Element | Window, type: string, x: number, y: number, pointerType = "mouse") => {
  const event = new MouseEvent(type, { clientX: x, clientY: y, bubbles: true, cancelable: true, button: 0 });
  Object.assign(event, { pointerId: 1, pointerType });
  fireEvent(target, event);
  return event;
};

describe("map navigation", () => {
  it("drags in both directions without selecting a node, but still allows clicks", () => {
    const { viewport, node, onSelect } = setup();
    pointer(node, "pointerdown", 100, 100);
    pointer(window, "pointermove", 60, 40);
    expect(viewport.scrollLeft).toBe(140);
    expect(viewport.scrollTop).toBe(260);
    expect(viewport).toHaveClass("dragging");
    pointer(window, "pointerup", 60, 40);
    fireEvent.click(node);
    expect(onSelect).not.toHaveBeenCalled();
    expect(viewport).not.toHaveClass("dragging");
    pointer(node, "pointerdown", 100, 100);
    pointer(window, "pointermove", 102, 101);
    pointer(window, "pointerup", 102, 101);
    fireEvent.click(node);
    expect(onSelect).toHaveBeenCalledWith("root");
  });
  it("leaves touch gestures to native scrolling and stops an interrupted mouse drag", () => {
    const { viewport, node } = setup();
    const down = pointer(node, "pointerdown", 100, 100, "touch");
    const move = pointer(window, "pointermove", 20, 10, "touch");
    expect(down.defaultPrevented || move.defaultPrevented).toBe(false);
    expect(viewport.scrollLeft).toBe(100);
    pointer(node, "pointerdown", 100, 100);
    pointer(window, "pointermove", 60, 40);
    pointer(window, "pointercancel", 60, 40);
    pointer(window, "pointermove", 0, 0);
    expect(viewport.scrollLeft).toBe(140);
    expect(viewport).not.toHaveClass("dragging");
  });
  it("uses Shift+wheel for horizontal movement while preserving ordinary wheel, trackpad and browser zoom", () => {
    const { viewport, scrollBy } = setup();
    const wheel = (options: WheelEventInit) => { const event = new WheelEvent("wheel", { ...options, bubbles: true, cancelable: true }); fireEvent(viewport, event); return event; };
    expect(wheel({ deltaY: 120, shiftKey: true }).defaultPrevented).toBe(true);
    expect(scrollBy).toHaveBeenLastCalledWith({ left: 120, behavior: "instant" });
    wheel({ deltaY: -2, deltaMode: 1, shiftKey: true });
    expect(scrollBy).toHaveBeenLastCalledWith({ left: -32, behavior: "instant" });
    const count = scrollBy.mock.calls.length;
    for (const options of [{ deltaY: 100 }, { deltaX: 50, deltaY: 30 }, { deltaY: 100, shiftKey: true, ctrlKey: true }]) expect(wheel(options).defaultPrevented).toBe(false);
    expect(scrollBy).toHaveBeenCalledTimes(count);
  });
  it("supports arrow keys on the focused map without intercepting keys on nodes", () => {
    const { viewport, node, scrollBy, onSelect } = setup();
    fireEvent.keyDown(viewport, { key: "ArrowRight" });
    expect(scrollBy).toHaveBeenLastCalledWith({ left: 64, top: 0, behavior: "instant" });
    fireEvent.keyDown(viewport, { key: "ArrowUp", shiftKey: true });
    expect(scrollBy).toHaveBeenLastCalledWith({ left: 0, top: -256, behavior: "instant" });
    fireEvent.keyDown(node, { key: "ArrowDown" });
    expect(scrollBy).toHaveBeenCalledTimes(2);
    fireEvent.keyDown(node, { key: "Enter" });
    expect(onSelect).toHaveBeenCalledWith("root");
  });
});
