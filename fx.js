/* fx.js — motion layer: boot intro, event-stream fields, kinetic headline,
   stack band, diagram data flow, cursor, magnetic buttons, tilt.
   Everything degrades to a static page under prefers-reduced-motion. */
(function () {
  "use strict";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches && !/[?&]motion=1/.test(location.search);
  const fine = matchMedia("(pointer: fine)").matches;
  const root = document.documentElement;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ptr = { x: -1e4, y: -1e4, active: false };
  addEventListener("pointermove", (e) => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.active = true; }, { passive: true });
  document.addEventListener("pointerleave", () => { ptr.active = false; ptr.x = ptr.y = -1e4; });
  const onScreen = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };

  /* ------------------------------------------------------------ boot intro */
  function boot() {
    let seen = false;
    try { seen = sessionStorage.getItem("fx-boot") === "1"; sessionStorage.setItem("fx-boot", "1"); } catch (e) { /* ignore */ }
    if (reduced || seen) return Promise.resolve();
    const lines = [
      ["$ docker compose up", ""],
      ["kafka", "ready"],
      ["postgres · redis", "ready"],
      ["10 services", "healthy"],
      ["portfolio", "live"],
    ];
    const ov = document.createElement("div");
    ov.className = "fx-boot";
    ov.setAttribute("aria-hidden", "true");
    ov.innerHTML = '<div class="fx-boot-half fx-boot-top"></div><div class="fx-boot-half fx-boot-bot"></div><pre class="fx-boot-log"></pre><div class="fx-boot-bar"><i></i></div>';
    document.body.appendChild(ov);
    root.classList.add("fx-booting");
    const log = ov.querySelector(".fx-boot-log");
    const bar = ov.querySelector(".fx-boot-bar i");
    return new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return; done = true;
        ov.classList.add("open");
        root.classList.remove("fx-booting");
        resolve();
        setTimeout(() => ov.remove(), 900);
      };
      lines.forEach((l, i) => setTimeout(() => {
        const row = document.createElement("span");
        row.innerHTML = l[1] ? `<b>${l[0]}</b><em>${l[1]}</em>` : `<b>${l[0]}</b>`;
        log.appendChild(row);
        bar.style.transform = `scaleX(${(i + 1) / lines.length})`;
      }, 90 + i * 170));
      setTimeout(finish, 90 + lines.length * 170 + 240);
      ["pointerdown", "keydown", "wheel", "touchstart"].forEach((t) => addEventListener(t, finish, { once: true, passive: true }));
    });
  }

  /* ------------------------------------------------------------ event-stream field */
  const BLUES = ["#4f6dff", "#6f88ff", "#8fa2ff", "#3b5bff", "#b4c1ff"];
  const EVENTS = ["#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#5ad1ff"];

  function Field(host, opts) {
    const cv = document.createElement("canvas");
    cv.className = "fx-field";
    cv.setAttribute("aria-hidden", "true");
    host.prepend(cv);
    const ctx = cv.getContext("2d");
    let W = 0, H = 0, lanes = [], parts = [], rings = [], born = performance.now(), lastW = 0, lastH = 0;
    const mode = opts.mode || "lanes";

    function laneY(l, x, t) { return l.y + Math.sin(x * l.f + l.ph + t * 0.00025 * l.speed) * l.amp; }

    function spawn(init) {
      const ev = Math.random() < 0.05;
      const p = {
        l: (Math.random() * lanes.length) | 0,
        off: (Math.random() - 0.5) * (mode === "sink" ? 1 : 16),
        sp: 0.7 + Math.random() * 0.9,
        s: ev ? 2.1 : 0.8 + Math.random() * 1.2,
        c: ev ? EVENTS[(Math.random() * EVENTS.length) | 0] : BLUES[(Math.random() * BLUES.length) | 0],
        a: ev ? 0.95 : 0.3 + Math.random() * 0.5,
        vx: 0, vy: 0, life: 1,
      };
      if (mode === "sink") {
        const edge = Math.random();
        p.x = init ? Math.random() * W : (edge < 0.7 ? -10 : Math.random() * W);
        p.y = init ? Math.random() * H : (edge < 0.7 ? Math.random() * H : (Math.random() < 0.5 ? -10 : H + 10));
      } else {
        p.x = init ? Math.random() * W : -20 - Math.random() * 80;
        p.y = init ? Math.random() * H : laneY(lanes[p.l], p.x, performance.now()) + p.off;
      }
      return p;
    }

    function size() {
      const r = host.getBoundingClientRect();
      if (Math.abs(r.width - lastW) < 4 && Math.abs(r.height - lastH) < 4 && parts.length) return;
      lastW = r.width; lastH = r.height;
      const dpr = Math.min(1.75, devicePixelRatio || 1);
      W = r.width; H = r.height;
      cv.width = W * dpr; cv.height = H * dpr;
      cv.style.width = W + "px"; cv.style.height = H + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = opts.lanes || 9;
      lanes = [];
      for (let i = 0; i < n; i++) {
        lanes.push({ y: H * (0.08 + 0.84 * (i + 0.5) / n), amp: 10 + Math.random() * 34, f: 0.0016 + Math.random() * 0.003, ph: Math.random() * 6.28, speed: 0.7 + Math.random() * 1.2 });
      }
      const count = Math.round(clamp((W * H) / (opts.density || 650), 180, opts.max || 1600));
      parts = [];
      for (let i = 0; i < count; i++) parts.push(spawn(true));
    }

    function target() {
      const t = opts.target && opts.target.getBoundingClientRect();
      const h = host.getBoundingClientRect();
      return t ? { x: t.left - h.left + t.width / 2, y: t.top - h.top + t.height / 2 } : { x: W * 0.8, y: H / 2 };
    }

    function step(now) {
      const h = host.getBoundingClientRect();
      const mx = ptr.x - h.left, my = ptr.y - h.top;
      const spring = 0.0009 + 0.011 * clamp((now - born) / 2200, 0, 1); // particles converge into lanes on load
      const R = 150, R2 = R * R;
      const tg = mode === "sink" ? target() : null;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        if (mode === "sink") {
          const dx = tg.x - p.x, dy = tg.y - p.y, d = Math.hypot(dx, dy) || 1;
          const sw = p.off * 0.9; // swirl so streams curve in
          const ux = dx / d, uy = dy / d;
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
        if (ptr.active && d2 < R2) {
          const d = Math.sqrt(d2) || 1, f = (1 - d / R) * 1.1;
          p.vx += (dx / d * 0.6 - dy / d * 1.5) * f;
          p.vy += (dy / d * 0.6 + dx / d * 1.5) * f;
        }
        for (let k = 0; k < rings.length; k++) {
          const r = rings[k], rx = p.x - r.x, ry = p.y - r.y, rd = Math.hypot(rx, ry) || 1;
          const band = Math.abs(rd - r.r);
          if (band < 26) { const f = (1 - band / 26) * r.f; p.vx += rx / rd * f; p.vy += ry / rd * f; }
        }
        p.x += p.vx; p.y += p.vy;
        if (p.life < 1) p.life -= 0.012;
        if (p.x > W + 30 || p.x < -140 || p.y < -80 || p.y > H + 80 || p.life <= 0) parts[i] = spawn(false);
      }
      for (let k = rings.length - 1; k >= 0; k--) { const r = rings[k]; r.r += 7; r.f *= 0.955; if (r.r > r.max) rings.splice(k, 1); }
    }

    function draw(now) {
      ctx.clearRect(0, 0, W, H);
      if (mode === "lanes") {
        ctx.lineWidth = 1;
        for (const l of lanes) {
          ctx.strokeStyle = "rgba(120,140,255,0.055)";
          ctx.beginPath();
          for (let x = 0; x <= W; x += 24) { const y = laneY(l, x, now); x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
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
    }

    function burst(x, y, color) {
      rings.push({ x, y, r: 4, f: 3.2, max: Math.max(W, H) * 0.6, c: color || "#8fa2ff" });
      for (let i = 0; i < 26; i++) {
        const p = spawn(true), a = Math.random() * 6.283, v = 2 + Math.random() * 5;
        p.x = x; p.y = y; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v; p.s = 2.1; p.a = 0.95;
        p.c = color || EVENTS[(Math.random() * EVENTS.length) | 0]; p.life = 0.999;
        parts.push(p);
      }
    }
    function broadcast(color) { // a lab event fans out over every lane
      for (let i = 0; i < lanes.length * 3; i++) {
        const p = spawn(false); p.x = -10 - Math.random() * 120; p.s = 2.2; p.a = 0.9; p.c = color; p.sp = 2; p.life = 0.999;
        p.y = laneY(lanes[p.l], p.x, performance.now());
        parts.push(p);
      }
    }

    size();
    if (reduced) { for (let i = 0; i < 260; i++) step(born + 2400 + i * 16); draw(born); }
    else {
      const loop = (now) => { if (onScreen(host) && !document.hidden) { step(now); draw(now); } requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    }
    if ("ResizeObserver" in window) new ResizeObserver(() => { size(); if (reduced) draw(performance.now()); }).observe(host);
    if (opts.clickable && !reduced) {
      host.addEventListener("pointerdown", (e) => {
        if (e.target.closest("a,button,input,.lab,[role=tab]")) return;
        const h = host.getBoundingClientRect();
        burst(e.clientX - h.left, e.clientY - h.top);
      });
    }
    return { burst, broadcast };
  }

  /* ------------------------------------------------------------ kinetic headline */
  function kinetic(h1) {
    if (!h1) return;
    const BASE = 760, THIN = 260, R = 190;
    let chars = [], mo = null, lastW = 0;

    function build(animate) {
      mo && mo.disconnect();
      const text = (h1.dataset.fxText = h1.textContent.replace(/\s+/g, " ").trim());
      h1.setAttribute("aria-label", text);
      h1.textContent = "";
      const words = text.split(" ");
      const wEls = words.map((w, wi) => {
        const ws = document.createElement("span");
        ws.className = "fx-w";
        ws.setAttribute("aria-hidden", "true");
        [...w].forEach((c) => { const s = document.createElement("span"); s.className = "fx-c"; s.textContent = c; ws.appendChild(s); });
        h1.appendChild(ws);
        if (wi < words.length - 1) h1.appendChild(document.createTextNode(" "));
        return ws;
      });
      // freeze line breaks at the heaviest weight so thinning letters never reflow lines
      const rows = [];
      wEls.forEach((w) => { const top = w.offsetTop; let r = rows.find((x) => Math.abs(x.top - top) < 4); if (!r) rows.push(r = { top, ws: [] }); r.ws.push(w); });
      h1.textContent = "";
      rows.forEach((r, ri) => {
        const line = document.createElement("span"); line.className = "fx-line"; line.setAttribute("aria-hidden", "true");
        const inner = document.createElement("span"); inner.className = "fx-line-in"; inner.style.setProperty("--i", ri);
        r.ws.forEach((w, i) => { inner.appendChild(w); if (i < r.ws.length - 1) inner.appendChild(document.createTextNode(" ")); });
        line.appendChild(inner); h1.appendChild(line);
        if (ri < rows.length - 1) h1.appendChild(document.createTextNode(" "));
      });
      chars = [...h1.querySelectorAll(".fx-c")].map((el, i) => ({ el, i, w: BASE }));
      lastW = h1.clientWidth;
      if (animate && !reduced) {
        h1.classList.remove("fx-in", "fx-live"); void h1.offsetWidth; h1.classList.add("fx-in");
        chars.forEach((c) => { c.el.style.fontWeight = 120; c.el.style.transitionDelay = `${380 + c.i * 16}ms`; });
        void h1.offsetWidth;
        requestAnimationFrame(() => chars.forEach((c) => { c.el.style.fontWeight = BASE; }));
        clearTimeout(h1._fxT);
        h1._fxT = setTimeout(() => { chars.forEach((c) => { c.el.style.transitionDelay = ""; }); h1.classList.add("fx-live"); }, 1400 + chars.length * 16);
      } else h1.classList.add("fx-live");
      mo && mo.observe(h1, { childList: true, characterData: true, subtree: true });
    }

    function frame() {
      if (fine && h1.classList.contains("fx-live") && onScreen(h1)) {
        for (const c of chars) {
          let goal = BASE;
          if (ptr.active) {
            const r = c.el.getBoundingClientRect();
            const d = Math.hypot(ptr.x - (r.left + r.width / 2), ptr.y - (r.top + r.height / 2));
            if (d < R) goal = BASE - (BASE - THIN) * (1 - d / R) ** 1.6;
          }
          goal = Math.round(goal / 10) * 10;
          if (goal !== c.w) { c.w = goal; c.el.style.fontWeight = goal; }
        }
      }
      requestAnimationFrame(frame);
    }

    const start = () => {
      build(true);
      mo = new MutationObserver(() => build(true)); // language switch replaces the text
      mo.observe(h1, { childList: true, characterData: true, subtree: true });
      addEventListener("resize", () => { if (Math.abs(h1.clientWidth - lastW) > 4) { h1.textContent = h1.dataset.fxText; } });
      if (!reduced) requestAnimationFrame(frame);
    };
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(start);
  }

  /* ------------------------------------------------------------ stack band */
  function band() {
    const el = document.querySelector(".stackband");
    if (!el || reduced) return;
    const rows = [...el.querySelectorAll(".stackband-track")];
    rows.forEach((t) => { t.innerHTML += t.innerHTML; }); // seamless loop
    const st = rows.map((t, i) => ({ t, x: 0, dir: i % 2 ? 1 : -1 }));
    let lastY = scrollY, vel = 0, skew = 0;
    const loop = () => {
      const dy = scrollY - lastY; lastY = scrollY;
      vel += (dy - vel) * 0.12;
      skew += (clamp(vel * 0.35, -12, 12) - skew) * 0.15;
      if (onScreen(el)) {
        st.forEach((s) => {
          const half = s.t.scrollWidth / 2;
          s.x += s.dir * (0.45 + Math.abs(vel) * 0.55);
          if (s.x <= -half) s.x += half; if (s.x > 0) s.x -= half;
          s.t.style.transform = `translate3d(${s.x}px,0,0) skewX(${(-skew * s.dir).toFixed(2)}deg)`;
        });
      }
      requestAnimationFrame(loop);
    };
    st.forEach((s) => { if (s.dir > 0) s.x = -s.t.scrollWidth / 2; });
    requestAnimationFrame(loop);
  }

  /* ------------------------------------------------------------ diagram data flow */
  function flows() {
    if (reduced) return;
    document.querySelectorAll(".diagram svg").forEach((svg) => {
      svg.querySelectorAll(".d-edge").forEach((p, i) => {
        const c = p.cloneNode(false);
        c.removeAttribute("marker-end");
        c.setAttribute("class", "d-flow");
        c.style.animationDelay = `${-(i * 0.37) % 1.6}s`;
        p.after(c);
      });
    });
  }

  /* ------------------------------------------------------------ cursor, magnet, tilt */
  function cursor() {
    if (!fine || reduced) return;
    const ring = document.createElement("div"); ring.className = "fx-cursor"; ring.setAttribute("aria-hidden", "true");
    const dot = document.createElement("div"); dot.className = "fx-cursor-dot"; dot.setAttribute("aria-hidden", "true");
    document.body.append(ring, dot);
    let x = -100, y = -100, s = 1, goalS = 1;
    addEventListener("pointerover", (e) => {
      const hot = e.target.closest("a,button,[role=tab],summary,input,label");
      goalS = hot ? 2.1 : 1;
      ring.classList.toggle("on-hot", !!hot);
    }, { passive: true });
    addEventListener("pointerdown", () => ring.classList.add("press"));
    addEventListener("pointerup", () => ring.classList.remove("press"));
    const loop = () => {
      x += (ptr.x - x) * 0.18; y += (ptr.y - y) * 0.18; s += (goalS - s) * 0.18;
      ring.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) scale(${s.toFixed(3)})`;
      dot.style.transform = `translate3d(${ptr.x}px,${ptr.y}px,0) translate(-50%,-50%)`;
      ring.style.opacity = dot.style.opacity = ptr.active ? 1 : 0;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  function magnetic() {
    if (!fine || reduced) return;
    document.querySelectorAll(".btn, .lab-btn").forEach((b) => {
      b.classList.add("fx-mag");
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        b.style.transform = `translate(${dx * 0.22}px, ${dy * 0.32}px)`;
      });
      b.addEventListener("pointerleave", () => { b.style.transform = ""; });
    });
  }

  function tilt() {
    if (!fine || reduced) return;
    document.querySelectorAll(".diagram, .codecard").forEach((el) => {
      el.classList.add("fx-tilt");
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        el.style.setProperty("--rx", `${((0.5 - py) * 5).toFixed(2)}deg`);
        el.style.setProperty("--ry", `${((px - 0.5) * 7).toFixed(2)}deg`);
        el.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
        el.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
        el.classList.add("tilting");
      });
      el.addEventListener("pointerleave", () => { el.classList.remove("tilting"); el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); });
    });
  }

  /* ------------------------------------------------------------ wire up */
  const ready = boot();
  const hero = document.querySelector(".hero-lab");
  const contact = document.querySelector(".contact");
  let heroField = null;
  if (hero) heroField = Field(hero, { lanes: 11, density: 520, max: 1700, clickable: true });
  if (contact) Field(contact, { mode: "sink", density: 1100, max: 700, target: contact.querySelector(".btn-lg") });
  document.addEventListener("lab:travel", (e) => { if (heroField && e.detail && e.detail.color) heroField.broadcast(e.detail.color); });
  ready.then(() => kinetic(document.getElementById("hero-title")));
  band(); flows(); cursor(); magnetic(); tilt();
})();
