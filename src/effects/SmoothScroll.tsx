/** Lenis smooth scrolling (skipped for reduced motion) + a spring-driven reading progress bar. */
import { useEffect } from "react";
import Lenis from "lenis";
import { motion, useScroll, useSpring } from "motion/react";
import { calmMotion, reducedMotion } from "../lib/env";

export function SmoothScroll() {
  useEffect(() => {
    if (calmMotion) return;
    const lenis = new Lenis({ anchors: { offset: -72 }, lerp: 0.11, wheelMultiplier: 1 });
    let raf = 0;
    const loop = (t: number) => { lenis.raf(t); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    (window as unknown as { __lenis?: Lenis }).__lenis = lenis;
    return () => { cancelAnimationFrame(raf); lenis.destroy(); };
  }, []);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 220, damping: 34, restDelta: 0.001 });
  return <motion.div className="progress-bar" aria-hidden="true" style={{ scaleX, transformOrigin: "0 50%" }} />;
}

/** Scrolls to an in-page anchor through Lenis when available. */
export function scrollToHash(hash: string) {
  const lenis = (window as unknown as { __lenis?: Lenis }).__lenis;
  const el = document.querySelector(hash);
  if (!el) return;
  if (lenis) lenis.scrollTo(el as HTMLElement, { offset: -72 });
  else el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
}
