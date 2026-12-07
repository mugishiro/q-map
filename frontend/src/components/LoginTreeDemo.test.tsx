import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LoginTreeDemo } from "./LoginTreeDemo";
import { DEMO_FADE_DURATION, DEMO_INTERVAL } from "./login-demo-graph";

describe("login diagram playback", () => {
  let hidden = false;

  beforeEach(() => {
    vi.useFakeTimers();
    hidden = false;
    sessionStorage.clear();
    vi.spyOn(document, "hidden", "get").mockImplementation(() => hidden);
    vi.stubGlobal("requestAnimationFrame", vi.fn(() => 1));
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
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
    const diagram = container.querySelector(".login-demo-body")!;
    let previous = diagram.getAttribute("data-pattern");
    for (let cycle = 0; cycle < 3; cycle++) {
      act(() => vi.advanceTimersByTime(DEMO_INTERVAL - DEMO_FADE_DURATION - 1));
      expect(diagram).not.toHaveClass("fading");
      expect(diagram).toHaveAttribute("data-pattern", previous);
      act(() => vi.advanceTimersByTime(1));
      expect(diagram).toHaveClass("fading");
      act(() => vi.advanceTimersByTime(DEMO_FADE_DURATION));
      expect(diagram.getAttribute("data-pattern")).not.toBe(previous);
      expect(diagram).not.toHaveClass("fading");
      previous = diagram.getAttribute("data-pattern");
    }
    unmount();
    expect(cancelAnimationFrame).toHaveBeenCalled();
  });

  it("shows a completed static tree when reduced motion is requested", () => {
    vi.mocked(window.matchMedia).mockReturnValue({
      matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    } as unknown as MediaQueryList);
    const { container } = render(<LoginTreeDemo />);
    const diagram = container.querySelector(".login-demo-body")!;
    const previous = diagram.getAttribute("data-pattern");
    act(() => vi.advanceTimersByTime(DEMO_INTERVAL * 3));
    expect(diagram).toHaveAttribute("data-pattern", previous);
    expect(requestAnimationFrame).not.toHaveBeenCalled();
    container.querySelectorAll(".demo-tree-node").forEach((node) => expect(node).toHaveAttribute("opacity", "1"));
  });

  it("suspends playback while the page is hidden and restarts on return", () => {
    const { container } = render(<LoginTreeDemo />);
    const diagram = container.querySelector(".login-demo-body")!;
    const previous = diagram.getAttribute("data-pattern");
    hidden = true;
    fireEvent(document, new Event("visibilitychange"));
    act(() => vi.advanceTimersByTime(DEMO_INTERVAL * 3));
    expect(diagram).toHaveAttribute("data-pattern", previous);
    hidden = false;
    fireEvent(document, new Event("visibilitychange"));
    act(() => vi.advanceTimersByTime(DEMO_INTERVAL));
    expect(diagram.getAttribute("data-pattern")).not.toBe(previous);
  });
});
