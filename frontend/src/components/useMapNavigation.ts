import { useEffect, useState, type RefObject } from "react";

export function useMapNavigation(viewport: RefObject<HTMLDivElement>) {
  const [dragging, setDragging] = useState(false);
  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    let drag: { id: number; x: number; y: number; left: number; top: number; moved: boolean } | null = null;
    let suppressClick = false;
    const down = (event: PointerEvent) => {
      suppressClick = false;
      // Touch uses native scrolling, including momentum and gesture cancellation.
      if (event.pointerType !== "mouse" || (event.button !== 0 && event.button !== 1)) return;
      if (element.scrollWidth <= element.clientWidth && element.scrollHeight <= element.clientHeight) return;
      const bounds = element.getBoundingClientRect();
      if (event.clientX >= bounds.left + element.clientLeft + element.clientWidth || event.clientY >= bounds.top + element.clientTop + element.clientHeight) return;
      if (event.button === 1) event.preventDefault();
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: element.scrollLeft, top: element.scrollTop, moved: false };
    };
    const move = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      if (!drag.moved) {
        if (Math.hypot(dx, dy) < 5) return;
        drag.moved = true;
        element.setPointerCapture?.(event.pointerId);
        element.focus({ preventScroll: true });
        setDragging(true);
      }
      suppressClick = true;
      event.preventDefault();
      element.scrollLeft = drag.left - dx;
      element.scrollTop = drag.top - dy;
    };
    const finish = (event?: PointerEvent) => {
      if (!drag || (event && drag.id !== event.pointerId)) return;
      const id = drag.id;
      drag = null;
      if (element.hasPointerCapture?.(id)) element.releasePointerCapture(id);
      setDragging(false);
    };
    const click = (event: MouseEvent) => {
      if (!suppressClick) return;
      event.preventDefault();
      event.stopPropagation();
      suppressClick = false;
    };
    const wheel = (event: WheelEvent) => {
      if (!event.shiftKey || event.ctrlKey || event.metaKey || event.deltaX || !event.deltaY) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientWidth : 1;
      element.scrollBy({ left: event.deltaY * unit, behavior: "instant" });
    };
    const key = (event: KeyboardEvent) => {
      if (event.target !== element || event.ctrlKey || event.metaKey || event.altKey) return;
      const step = event.shiftKey ? 256 : 64;
      const movement: Record<string, [number, number]> = {
        ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step],
        PageUp: [0, -element.clientHeight * 0.8], PageDown: [0, element.clientHeight * 0.8],
      };
      if (!movement[event.key]) return;
      event.preventDefault();
      const [left, top] = movement[event.key];
      element.scrollBy({ left, top, behavior: "instant" });
    };
    const blur = () => finish();
    element.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    window.addEventListener("blur", blur);
    element.addEventListener("lostpointercapture", finish);
    element.addEventListener("click", click, true);
    element.addEventListener("auxclick", click, true);
    element.addEventListener("wheel", wheel, { passive: false });
    element.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
      window.removeEventListener("blur", blur);
      element.removeEventListener("pointerdown", down);
      element.removeEventListener("lostpointercapture", finish);
      element.removeEventListener("click", click, true);
      element.removeEventListener("auxclick", click, true);
      element.removeEventListener("wheel", wheel);
      element.removeEventListener("keydown", key);
      if (drag && element.hasPointerCapture?.(drag.id)) element.releasePointerCapture(drag.id);
    };
  }, [viewport]);
  return dragging;
}
