/** Motion preferences. `?motion=1` forces full motion (useful in test browsers that report reduced motion). */
export const reducedMotion =
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
  !/[?&]motion=1/.test(location.search);

export const finePointer = typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches;

export const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** Shared pointer position (viewport coordinates), updated once for every consumer. */
export const pointer = { x: -1e4, y: -1e4, active: false };
if (typeof window !== "undefined") {
  addEventListener("pointermove", (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true; }, { passive: true });
  document.addEventListener("pointerleave", () => { pointer.active = false; pointer.x = pointer.y = -1e4; });
}

export const onScreen = (el: Element | null) => {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return r.bottom > 0 && r.top < innerHeight;
};
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
