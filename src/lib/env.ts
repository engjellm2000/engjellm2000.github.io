/**
 * Motion levels.
 * - "full": everything.
 * - "calm": the OS asks for reduced motion but the visitor made no choice here. Animations still run,
 *   only the large vestibular effects (smooth-scroll hijack, scroll skew, camera sway) are toned down.
 * - "off": the visitor switched motion off with the header toggle (stored), or `?motion=0`.
 * `?motion=1` forces "full".
 */
export type MotionLevel = "full" | "calm" | "off";
const MOTION_KEY = "em-motion";
function readLevel(): MotionLevel {
  if (typeof window === "undefined") return "full";
  const q = new URLSearchParams(location.search).get("motion");
  if (q === "1") return "full";
  if (q === "0") return "off";
  try {
    const saved = localStorage.getItem(MOTION_KEY);
    if (saved === "off" || saved === "full") return saved;
  } catch { /* ignore */ }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "calm" : "full";
}
export const motionLevel: MotionLevel = readLevel();
/** true only when motion is switched off entirely. */
export const reducedMotion = motionLevel === "off";
/** true when large, vestibular motion should be avoided. */
export const calmMotion = motionLevel !== "full";
export function setMotion(on: boolean) {
  try { localStorage.setItem(MOTION_KEY, on ? "full" : "off"); } catch { /* ignore */ }
  const url = new URL(location.href);
  url.searchParams.delete("motion");
  location.replace(url);
}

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
