import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LoginTreeDemo } from "./LoginTreeDemo";
import { DEMO_FADE_DURATION, createDemoGraph } from "./login-demo-graph";
import { createDemoStory } from "./login-demo-story";

describe("login diagram playback", () => {
  let hidden = false;
  let now = 0;
  let nextId = 0;
  const frames = new Map<number, FrameRequestCallback>();
  const tick = (time: number) => {
    now = time;
    act(() => { const pending = [...frames.values()]; frames.clear(); pending.forEach((callback) => callback(time)); });
  };

  beforeEach(() => {
    vi.useFakeTimers();
    hidden = false; now = 0; frames.clear();
    sessionStorage.clear();
    vi.spyOn(document, "hidden", "get").mockImplementation(() => hidden);
    vi.spyOn(Math, "random").mockReturnValue(0);
    vi.spyOn(performance, "now").mockImplementation(() => now);
    vi.stubGlobal("requestAnimationFrame", vi.fn((callback) => { frames.set(++nextId, callback); return nextId; }));
    vi.stubGlobal("cancelAnimationFrame", vi.fn((id) => frames.delete(id)));
    vi.stubGlobal("matchMedia", vi.fn(() => ({
      matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    })));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("holds, fades, and switches repeatedly without reloading the page", () => {
    const { container, unmount } = render(<LoginTreeDemo />);
    const diagram = () => container.querySelector(".login-demo-body")!;
    let previous = diagram().getAttribute("data-pattern");
    for (let cycle = 0; cycle < 3; cycle++) {
      const interval = Number(diagram().getAttribute("data-cycle-duration"));
      act(() => vi.advanceTimersByTime(interval - DEMO_FADE_DURATION - 1));
      expect(diagram()).not.toHaveClass("fading");
      expect(diagram()).toHaveAttribute("data-pattern", previous);
      act(() => vi.advanceTimersByTime(1));
      expect(diagram()).toHaveClass("fading");
      act(() => vi.advanceTimersByTime(DEMO_FADE_DURATION));
      expect(diagram().getAttribute("data-pattern")).not.toBe(previous);
      expect(diagram()).toHaveAttribute("data-example", String(cycle + 1));
      expect(diagram()).not.toHaveClass("fading");
      previous = diagram().getAttribute("data-pattern");
    }
    unmount();
    expect(cancelAnimationFrame).toHaveBeenCalled();
  });

  it("shows a completed static tree when reduced motion is requested", () => {
    vi.mocked(window.matchMedia).mockReturnValue({
      matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    } as unknown as MediaQueryList);
    const { container } = render(<LoginTreeDemo />);
    const diagram = () => container.querySelector(".login-demo-body")!;
    const previous = diagram().getAttribute("data-pattern");
    act(() => vi.advanceTimersByTime(300000));
    expect(diagram()).toHaveAttribute("data-pattern", previous);
    expect(requestAnimationFrame).not.toHaveBeenCalled();
    container.querySelectorAll(".qtree-node").forEach((node) => expect(node).toHaveAttribute("opacity", "1"));
  });

  it("suspends playback while the page is hidden and restarts on return", () => {
    const { container } = render(<LoginTreeDemo />);
    const diagram = () => container.querySelector(".login-demo-body")!;
    const previous = diagram().getAttribute("data-pattern");
    hidden = true;
    fireEvent(document, new Event("visibilitychange"));
    act(() => vi.advanceTimersByTime(300000));
    expect(diagram()).toHaveAttribute("data-pattern", previous);
    hidden = false;
    fireEvent(document, new Event("visibilitychange"));
    act(() => vi.advanceTimersByTime(Number(diagram().getAttribute("data-cycle-duration"))));
    expect(diagram().getAttribute("data-pattern")).not.toBe(previous);
  });

  it("shows only the selected node's ancestors, including when returning to an older branch", () => {
    const story = createDemoStory(createDemoGraph(0));
    const { container } = render(<LoginTreeDemo />);
    const diagram = () => container.querySelector(".login-demo-body")!;
    const renderedPath = () => Array.from(container.querySelectorAll(".demo-exchange"), (item) => item.getAttribute("data-node-id"));
    const revisit = story.phases.find((item) => item.kind === "select")!;
    const last = revisit.from;
    const branch = story.phases.find((item) => item.kind === "grow" && item.node === last)!;
    tick(branch.start + 100);
    expect(diagram()).toHaveAttribute("data-selected-node", `node-${last}`);
    expect(renderedPath()).toEqual(["node-0", "node-1", "node-2"]);
    expect(container.querySelector(`.demo-exchange[data-node-id="node-${last}"] [data-role="user"]`))
      .toHaveTextContent(story.exchanges[last].question);
    expect(container.querySelector(`.demo-exchange[data-node-id="node-${last}"] [data-role="assistant"]`)).toBeNull();
    tick(branch.end + 250);
    expect(container.querySelector(`.demo-exchange[data-node-id="node-${last}"] [data-role="assistant"]`))
      .toHaveTextContent(story.exchanges[last].answer);
    tick(revisit.end - 1);
    expect(renderedPath()).toEqual(["node-0"]);
    const alternative = story.phases.find((item) => item.kind === "grow" && item.node === last + 1)!;
    tick(alternative.start + 100);
    expect(renderedPath()).toEqual(["node-0", `node-${last + 1}`]);
    expect(container).not.toHaveTextContent(story.exchanges[last].answer);
    expect(container.querySelector(`.qtree-node[data-node-id="node-${last}"]`)).not.toBeNull();
  });
});
