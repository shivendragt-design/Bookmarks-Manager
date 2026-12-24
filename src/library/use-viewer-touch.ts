import { useLayoutEffect, useRef } from "react";
import type { PointerEvent } from "react";

type Point = { x: number; y: number; time: number };
type Contact = Point & {
  id: number;
  axis: "pending" | "pull" | "ignore";
  last: Point;
  speed: number;
  offset: number;
};
type StageEvent = PointerEvent<HTMLDivElement>;
function point(e: StageEvent): Point {
  return { x: e.clientX, y: e.clientY, time: e.timeStamp };
}

export function useViewerTouch(
  zoom: boolean,
  toggle: () => void,
  focusRef: React.RefObject<{ x: number; y: number } | null>,
  close: () => void,
) {
  const contact = useRef<Contact | null>(null);
  const tap = useRef<Point | null>(null);

  const frame = useRef(0);
  const offset = useRef(0);
  const viewer = useRef<HTMLDialogElement | null>(null);

  function position(y: number) {
    const dialog = viewer.current;
    if (!dialog) return;
    offset.current = y;
    dialog.style.translate = y ? "0 " + y + "px" : "";
    dialog.style.opacity = y
      ? String(1 - Math.min(y / window.innerHeight, 1) * 0.55)
      : "";
    dialog.toggleAttribute("data-pulling", y > 0);
  }
  useLayoutEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      if (viewer.current) {
        viewer.current.style.translate = "";
        viewer.current.style.opacity = "";
        viewer.current.removeAttribute("data-pulling");
      }
    },
    [],
  );

  function release(dismiss: boolean, speed: number) {
    cancelAnimationFrame(frame.current);
    const target = dismiss ? window.innerHeight : 0;
    if (
      !offset.current ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      position(0);
      if (dismiss) close();
      return;
    }
    // Critically damped release, seeded with the final finger velocity in px/ms.
    const start = performance.now(),
      distance = offset.current - target;
    const rate = dismiss ? 0.024 : 0.034;
    const impulse = speed + rate * distance;
    function step(now: number) {
      const t = Math.max(0, now - start);
      const y = target + (distance + impulse * t) * Math.exp(-rate * t);
      if (
        Math.abs(y - target) < 1 ||
        t > 350 ||
        y < 0 ||
        y > window.innerHeight
      ) {
        position(0);
        if (dismiss) close();
        return;
      }
      position(y);
      frame.current = requestAnimationFrame(step);
    }
    frame.current = requestAnimationFrame(step);
  }
  function cancel() {
    contact.current = null;
    tap.current = null;
    if (offset.current) release(false, 0);
  }
  function start(e: StageEvent) {
    if (e.pointerType !== "touch") return;
    if (!e.isPrimary) {
      cancel();
      return;
    }
    const dialog = e.currentTarget.closest("dialog");
    if (!dialog || dialog.dataset.closing) return;
    viewer.current = dialog;
    cancelAnimationFrame(frame.current);
    const p = point(e);
    contact.current = {
      ...p,
      id: e.pointerId,
      last: p,
      speed: 0,
      axis: offset.current ? "pull" : "pending",
      offset: offset.current,
    };
  }
  function move(e: StageEvent) {
    const c = contact.current;
    if (!c || e.pointerId !== c.id) return;
    const p = point(e),
      dx = p.x - c.x,
      dy = p.y - c.y;
    if (c.axis === "pending" && Math.hypot(dx, dy) > 8) {
      tap.current = null;
      c.axis = !zoom && dy > Math.abs(dx) * 1.3 ? "pull" : "ignore";
    }
    if (c.axis !== "pull") return;
    const dt = p.time - c.last.time;
    if (dt > 0) c.speed = dt > 90 ? 0 : (p.y - c.last.y) / dt;
    c.last = p;
    position(Math.max(0, c.offset + dy));
  }
  function end(e: StageEvent) {
    const c = contact.current;
    if (!c || c.id !== e.pointerId) return;
    contact.current = null;
    const p = point(e);
    if (c.axis === "pull") {
      const speed = p.time - c.last.time > 80 ? 0 : c.speed;
      release(
        offset.current > window.innerHeight * 0.32 ||
          (offset.current > 48 && speed > 0.75),
        speed,
      );
      return;
    }
    if (
      c.axis !== "pending" ||
      p.time - c.time > 260 ||
      Math.hypot(p.x - c.x, p.y - c.y) > 10
    ) {
      tap.current = null;
      return;
    }
    const last = tap.current;
    tap.current = p;
    if (
      !last ||
      p.time - last.time > 320 ||
      Math.hypot(last.x - p.x, last.y - p.y) > 28
    )
      return;
    tap.current = null;
    const image = e.currentTarget.querySelector("img");
    if (!image) return;
    const rect = image.getBoundingClientRect();
    if (
      p.x < rect.left ||
      p.x > rect.right ||
      p.y < rect.top ||
      p.y > rect.bottom
    )
      return;
    focusRef.current = zoom
      ? null
      : {
          x: (p.x - rect.left) / rect.width,
          y: (p.y - rect.top) / rect.height,
        };
    toggle();
  }
  return {
    handlers: {
      onPointerDown: start,
      onPointerMove: move,
      onPointerUp: end,
      onPointerCancel: cancel,
    },
  };
}
