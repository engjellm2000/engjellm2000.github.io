/**
 * Canvas "event stream": particles flow along Kafka-like partition lanes (mode "lanes") or converge
 * on a target element (mode "sink"). The cursor swirls them, a click emits a burst, and the
 * returned handle lets the lab broadcast an event colour across every lane.
 */
import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { clamp, onScreen, pointer, reducedMotion } from "../lib/env";

const BLUES = ["#4f6dff", "#6f88ff", "#8fa2ff", "#3b5bff", "#b4c1ff"];
const EVENTS = ["#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#5ad1ff"];

type Lane = { y: number; amp: number; f: number; ph: number; speed: number };
type P = { x: number; y: number; vx: number; vy: number; l: number; off: number; sp: number; s: number; c: string; a: number; life: number; near?: number };
type Ring = { x: number; y: number; r: number; f: number; max: number; c: string };

export type FieldHandle = { broadcast: (color: string) => void };
type Props = { mode?: "lanes" | "sink"; lanes?: number; density?: number; max?: number; clickable?: boolean; target?: React.RefObject<HTMLElement | null>; className?: string };

export const EventField = forwardRef<FieldHandle, Props>(function EventField(
  { mode = "lanes", lanes: laneCount = 9, density = 650, max = 1600, clickable = false, target, className = "fx-field" }, ref,
) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const api = useRef<FieldHandle>({ broadcast: () => {} });
  useImperativeHandle(ref, () => ({ broadcast: (c) => api.current.broadcast(c) }), []);

  useEffect(() => {
    const cv = canvas.current!;
    const host = cv.parentElement!;
    const ctx = cv.getContext("2d")!;
    let W = 0, H = 0, lastW = 0, lastH = 0, raf = 0;
    let lanes: Lane[] = [], parts: P[] = [];
    const rings: Ring[] = [];
    const born = performance.now();
    const laneY = (l: Lane, x: number, t: number) => l.y + Math.sin(x * l.f + l.ph + t * 0.00025 * l.speed) * l.amp;

    const spawn = (init: boolean): P => {
      const ev = Math.random() < 0.05;
      const p: P = {
        l: (Math.random() * lanes.length) | 0, off: (Math.random() - 0.5) * (mode === "sink" ? 1 : 16),
        sp: 0.7 + Math.random() * 0.9, s: ev ? 2.1 : 0.8 + Math.random() * 1.2,
        c: ev ? EVENTS[(Math.random() * EVENTS.length) | 0] : BLUES[(Math.random() * BLUES.length) | 0],
        a: ev ? 0.95 : 0.3 + Math.random() * 0.5, vx: 0, vy: 0, life: 1, x: 0, y: 0,
      };
      if (mode === "sink") {
        const edge = Math.random();
        p.x = init ? Math.random() * W : edge < 0.7 ? -10 : Math.random() * W;
        p.y = init ? Math.random() * H : edge < 0.7 ? Math.random() * H : Math.random() < 0.5 ? -10 : H + 10;
      } else {
        p.x = init ? Math.random() * W : -20 - Math.random() * 80;
        p.y = init ? Math.random() * H : laneY(lanes[p.l], p.x, performance.now()) + p.off;
      }
      return p;
    };

    const size = () => {
      const r = host.getBoundingClientRect();
      if (Math.abs(r.width - lastW) < 4 && Math.abs(r.height - lastH) < 4 && parts.length) return;
      lastW = r.width; lastH = r.height;
      const dpr = Math.min(1.75, devicePixelRatio || 1);
      W = r.width; H = r.height;
      cv.width = W * dpr; cv.height = H * dpr;
      cv.style.width = W + "px"; cv.style.height = H + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lanes = Array.from({ length: laneCount }, (_, i) => ({
        y: H * (0.08 + (0.84 * (i + 0.5)) / laneCount), amp: 10 + Math.random() * 34,
        f: 0.0016 + Math.random() * 0.003, ph: Math.random() * 6.28, speed: 0.7 + Math.random() * 1.2,
      }));
      const count = Math.round(clamp((W * H) / density, 180, max));
      parts = Array.from({ length: count }, () => spawn(true));
    };

    const targetPoint = () => {
      const t = target?.current?.getBoundingClientRect();
      const h = host.getBoundingClientRect();
      return t ? { x: t.left - h.left + t.width / 2, y: t.top - h.top + t.height / 2 } : { x: W * 0.8, y: H / 2 };
    };

    const step = (now: number) => {
      const h = host.getBoundingClientRect();
      const mx = pointer.x - h.left, my = pointer.y - h.top;
      const spring = 0.0009 + 0.011 * clamp((now - born) / 2200, 0, 1);
      const R = 150, R2 = R * R;
      const tg = mode === "sink" ? targetPoint() : null;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        if (tg) {
          const dx = tg.x - p.x, dy = tg.y - p.y, d = Math.hypot(dx, dy) || 1;
          const sw = p.off * 0.9, ux = dx / d, uy = dy / d;
          const sp = p.sp * (1.2 + 2.4 * (1 - clamp(d / W, 0, 1)));
          p.vx += ((ux - uy * sw) * sp - p.vx) * 0.05;
          p.vy += ((uy + ux * sw) * sp - p.vy) * 0.05;
          if (d < 14) { parts[i] = spawn(false); continue; }
          p.near = clamp(1 - d / 160, 0, 1);
        } else {
          const l = lanes[p.l];
          const ty = laneY(l, p.x, now) + p.off;
          p.vx += (l.speed * p.sp * (p.s > 2 ? 2.2 : 1.4) - p.vx) * 0.04;
          p.vy += (clamp((ty - p.y) * spring * 6, -5, 5) - p.vy) * 0.1;
        }
        const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
        if (pointer.active && d2 < R2) {
          const d = Math.sqrt(d2) || 1, f = (1 - d / R) * 1.1;
          p.vx += ((dx / d) * 0.6 - (dy / d) * 1.5) * f;
          p.vy += ((dy / d) * 0.6 + (dx / d) * 1.5) * f;
        }
        for (const r of rings) {
          const rx = p.x - r.x, ry = p.y - r.y, rd = Math.hypot(rx, ry) || 1, band = Math.abs(rd - r.r);
          if (band < 26) { const f = (1 - band / 26) * r.f; p.vx += (rx / rd) * f; p.vy += (ry / rd) * f; }
        }
        p.x += p.vx; p.y += p.vy;
        if (p.life < 1) p.life -= 0.012;
        if (p.x > W + 30 || p.x < -140 || p.y < -80 || p.y > H + 80 || p.life <= 0) parts[i] = spawn(false);
      }
      for (let k = rings.length - 1; k >= 0; k--) { const r = rings[k]; r.r += 7; r.f *= 0.955; if (r.r > r.max) rings.splice(k, 1); }
    };

    const draw = (now: number) => {
      ctx.clearRect(0, 0, W, H);
      if (mode === "lanes") {
        ctx.lineWidth = 1;
        ctx.strokeStyle = "rgba(120,140,255,0.055)";
        for (const l of lanes) {
          ctx.beginPath();
          for (let x = 0; x <= W; x += 24) { const y = laneY(l, x, now); if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
          ctx.stroke();
        }
      }
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      for (const p of parts) {
        const len = p.s > 2 ? 9 : 6;
        const a = p.a * (p.life < 1 ? Math.max(0, p.life) : 1) * (p.near ? 1 - p.near * 0.7 : 1);
        ctx.globalAlpha = a;
        ctx.strokeStyle = p.c;
        ctx.lineWidth = p.s;
        ctx.beginPath();
        ctx.moveTo(p.x - p.vx * len, p.y - p.vy * len);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        if (p.s > 2) { ctx.globalAlpha = a * 0.18; ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, 6.283); ctx.fillStyle = p.c; ctx.fill(); }
      }
      for (const r of rings) {
        ctx.globalAlpha = clamp(r.f / 3, 0, 0.5);
        ctx.strokeStyle = r.c; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 6.283); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    };

    const burst = (x: number, y: number) => {
      rings.push({ x, y, r: 4, f: 3.2, max: Math.max(W, H) * 0.6, c: "#8fa2ff" });
      for (let i = 0; i < 26; i++) {
        const p = spawn(true), ang = Math.random() * 6.283, v = 2 + Math.random() * 5;
        Object.assign(p, { x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, s: 2.1, a: 0.95, life: 0.999, c: EVENTS[(Math.random() * EVENTS.length) | 0] });
        parts.push(p);
      }
    };
    api.current.broadcast = (color: string) => {
      if (reducedMotion || mode !== "lanes") return;
      for (let i = 0; i < lanes.length * 3; i++) {
        const p = spawn(false);
        Object.assign(p, { x: -10 - Math.random() * 120, s: 2.2, a: 0.9, c: color, sp: 2, life: 0.999 });
        p.y = laneY(lanes[p.l], p.x, performance.now());
        parts.push(p);
      }
    };

    size();
    const ro = new ResizeObserver(() => { size(); if (reducedMotion) draw(performance.now()); });
    ro.observe(host);
    if (reducedMotion) {
      for (let i = 0; i < 260; i++) step(born + 2400 + i * 16);
      draw(born);
    } else {
      const loop = (now: number) => { if (onScreen(host) && !document.hidden) { step(now); draw(now); } raf = requestAnimationFrame(loop); };
      raf = requestAnimationFrame(loop);
    }
    const onDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("a,button,input,.lab,[role=tab]")) return;
      const h = host.getBoundingClientRect();
      burst(e.clientX - h.left, e.clientY - h.top);
    };
    if (clickable && !reducedMotion) host.addEventListener("pointerdown", onDown);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); host.removeEventListener("pointerdown", onDown); };
  }, [mode, laneCount, density, max, clickable, target]);

  return <canvas ref={canvas} className={className} aria-hidden="true" />;
});
