/**
 * Headline whose letters gain weight on load (lines rise out of a mask) and thin out near the cursor.
 * Lines are measured at full weight and frozen, so changing weights never reflows the text.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { finePointer, onScreen, pointer, reducedMotion } from "../lib/env";

const BASE = 760, THIN = 260, R = 190;

export function KineticHeadline({ text, id, start }: { text: string; id: string; start: boolean }) {
  const h1 = useRef<HTMLHeadingElement>(null);
  const [lines, setLines] = useState<string[][] | null>(null);
  const [width, setWidth] = useState(0);
  const [live, setLive] = useState(false);
  const words = text.split(/\s+/);

  // 1) render words flat, 2) group them by their measured line, 3) render frozen lines
  useLayoutEffect(() => { setLines(null); setLive(false); }, [text, width]);
  useLayoutEffect(() => {
    if (lines || !h1.current) return;
    const rows: { top: number; ws: string[] }[] = [];
    h1.current.querySelectorAll<HTMLElement>(".fx-w").forEach((w, i) => {
      const top = w.offsetTop;
      let r = rows.find((x) => Math.abs(x.top - top) < 4);
      if (!r) rows.push((r = { top, ws: [] }));
      r.ws.push(words[i]);
    });
    setLines(rows.map((r) => r.ws));
  });

  // re-measure once the display font has loaded
  useEffect(() => { document.fonts?.ready.then(() => { setLines(null); setLive(false); }); }, []);

  useEffect(() => {
    const el = h1.current;
    if (!el) return;
    let last = el.clientWidth;
    const ro = new ResizeObserver(() => { if (Math.abs(el.clientWidth - last) > 4) { last = el.clientWidth; setWidth(last); } });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // load-in: letters animate from thin to bold (CSS transition with staggered delays)
  useEffect(() => {
    if (!lines || !start || !h1.current) return;
    const chars = [...h1.current.querySelectorAll<HTMLElement>(".fx-c")];
    if (reducedMotion) { chars.forEach((c) => { c.style.fontWeight = String(BASE); }); setLive(true); return; }
    chars.forEach((c, i) => { c.style.fontWeight = "120"; c.style.transitionDelay = `${380 + i * 16}ms`; });
    void h1.current.offsetWidth;
    const raf = requestAnimationFrame(() => chars.forEach((c) => { c.style.fontWeight = String(BASE); }));
    const tm = setTimeout(() => { chars.forEach((c) => { c.style.transitionDelay = ""; }); setLive(true); }, 1400 + chars.length * 16);
    return () => { cancelAnimationFrame(raf); clearTimeout(tm); };
  }, [lines, start]);

  // cursor lens
  useEffect(() => {
    if (!live || !finePointer || reducedMotion || !h1.current) return;
    const chars = [...h1.current.querySelectorAll<HTMLElement>(".fx-c")].map((el) => ({ el, w: BASE }));
    let raf = 0;
    const frame = () => {
      if (onScreen(h1.current)) {
        for (const c of chars) {
          let goal = BASE;
          if (pointer.active) {
            const r = c.el.getBoundingClientRect();
            const d = Math.hypot(pointer.x - (r.left + r.width / 2), pointer.y - (r.top + r.height / 2));
            if (d < R) goal = BASE - (BASE - THIN) * (1 - d / R) ** 1.6;
          }
          goal = Math.round(goal / 10) * 10;
          if (goal !== c.w) { c.w = goal; c.el.style.fontWeight = String(goal); }
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [live]);

  const word = (w: string, i: number) => (
    <span className="fx-w" key={i}>{[...w].map((c, j) => <span className="fx-c" key={j}>{c}</span>)}</span>
  );

  return (
    <h1 id={id} ref={h1} aria-label={text} className={`${start && lines ? "fx-in" : ""}${live ? " fx-live" : ""}`}>
      {lines
        ? lines.map((ws, li) => (
            <span className="fx-line" aria-hidden="true" key={`${text}-${li}`}>
              <span className="fx-line-in" style={{ ["--i" as string]: li }}>
                {ws.map((w, i) => <span key={i}>{i > 0 && " "}{word(w, i)}</span>)}
              </span>
              {li < lines.length - 1 && " "}
            </span>
          ))
        : <span aria-hidden="true" style={{ visibility: "hidden" }}>{words.map((w, i) => <span key={i}>{i > 0 && " "}{word(w, i)}</span>)}</span>}
    </h1>
  );
}
