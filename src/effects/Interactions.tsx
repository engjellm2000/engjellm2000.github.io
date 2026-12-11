/**
 * Pointer-driven details, wired once with event delegation so they work for every element
 * React renders later: blend-mode cursor ring, magnetic buttons, 3D tilt with glare.
 */
import { useEffect, useRef } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import { finePointer, reducedMotion } from "../lib/env";

const MAGNETIC = ".btn, .lab-btn, [data-magnetic]";
const TILT = ".diagram, .codecard";

export function Interactions() {
  useEffect(() => {
    if (!finePointer || reducedMotion) return;
    let magEl: HTMLElement | null = null;
    let tiltEl: HTMLElement | null = null;
    const move = (e: PointerEvent) => {
      const target = e.target as HTMLElement;
      const m = target.closest<HTMLElement>(MAGNETIC);
      if (magEl && magEl !== m) { magEl.style.transform = ""; }
      magEl = m;
      if (m) {
        const r = m.getBoundingClientRect();
        m.classList.add("fx-mag");
        m.style.transform = `translate(${(e.clientX - (r.left + r.width / 2)) * 0.22}px, ${(e.clientY - (r.top + r.height / 2)) * 0.32}px)`;
      }
      const t = target.closest<HTMLElement>(TILT);
      if (tiltEl && tiltEl !== t) { tiltEl.classList.remove("tilting"); tiltEl.style.setProperty("--rx", "0deg"); tiltEl.style.setProperty("--ry", "0deg"); }
      tiltEl = t;
      if (t) {
        const r = t.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        t.classList.add("fx-tilt", "tilting");
        t.style.setProperty("--rx", `${((0.5 - py) * 5).toFixed(2)}deg`);
        t.style.setProperty("--ry", `${((px - 0.5) * 7).toFixed(2)}deg`);
        t.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
        t.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
      }
    };
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, []);
  return finePointer && !reducedMotion ? <Cursor /> : null;
}

function Cursor() {
  const x = useMotionValue(-100), y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 520, damping: 40, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 520, damping: 40, mass: 0.6 });
  const ring = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const move = (e: PointerEvent) => {
      x.set(e.clientX); y.set(e.clientY);
      if (dot.current) dot.current.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0) translate(-50%,-50%)`;
      ring.current?.classList.add("on"); dot.current?.classList.add("on");
    };
    const over = (e: PointerEvent) => ring.current?.classList.toggle("on-hot", !!(e.target as HTMLElement).closest("a,button,[role=tab],[cmdk-item],input,label"));
    const leave = () => { ring.current?.classList.remove("on"); dot.current?.classList.remove("on"); };
    const down = () => ring.current?.classList.add("press");
    const up = () => ring.current?.classList.remove("press");
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerover", over, { passive: true });
    document.addEventListener("pointerleave", leave);
    addEventListener("pointerdown", down);
    addEventListener("pointerup", up);
    return () => {
      removeEventListener("pointermove", move); removeEventListener("pointerover", over);
      document.removeEventListener("pointerleave", leave); removeEventListener("pointerdown", down); removeEventListener("pointerup", up);
    };
  }, [x, y]);
  return (
    <>
      <motion.div ref={ring} className="fx-cursor" aria-hidden="true" style={{ x: sx, y: sy }} />
      <div ref={dot} className="fx-cursor-dot" aria-hidden="true" />
    </>
  );
}
