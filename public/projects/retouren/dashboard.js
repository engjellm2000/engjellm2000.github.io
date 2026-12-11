/* Interaktives KPI-Dashboard für die Retouren-Fallstudie.
   Rechnet alle Kennzahlen live aus window.RETURNS_DATA (synthetisch). Kein Framework. */
(function () {
  "use strict";
  const D = window.RETURNS_DATA;
  if (!D) return;

  const NS = "http://www.w3.org/2000/svg";
  const css = getComputedStyle(document.getElementById("dashboard"));
  const C = (name) => css.getPropertyValue(name).trim();
  const fmt = (v, d = 1) => v.toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d });
  const MONTHS = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const STEP_NAMES = ["Anmeldung → Label", "Label → Wareneingang", "Wareneingang → Prüfung", "Prüfung → Erstattung"];
  const STEP_COLORS = ["--series-1", "--series-2", "--series-3", "--series-4"];
  const BUCKETS = ["bis 7 Tage", "8–14 Tage", "15–21 Tage", "über 21 Tage"];

  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  };
  const text = (parent, x, y, str, attrs = {}) => {
    const t = el("text", { x, y, "font-size": 12, fill: C("--text-secondary"), ...attrs }, parent);
    t.textContent = str;
    return t;
  };
  // Path for a bar with 4px rounded data-end and a square baseline end.
  const barPath = (x, y, w, h, horizontal) => {
    const r = Math.min(4, horizontal ? w : h, horizontal ? h / 2 : w / 2);
    if (horizontal) return `M${x} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x}Z`;
    return `M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h}Z`;
  };
  const niceMax = (v) => {
    const step = v <= 2 ? 0.5 : v <= 10 ? 2 : v <= 25 ? 5 : 10;
    return Math.ceil(v / step) * step;
  };

  /* ---------- tooltip ---------- */
  const tip = document.getElementById("tooltip");
  function showTip(evt, rows) {
    tip.replaceChildren();
    rows.forEach(([value, label, color]) => {
      const row = document.createElement("div");
      row.className = "tt-row";
      if (color) {
        const k = document.createElement("span");
        k.className = "tt-key";
        k.style.background = color;
        row.appendChild(k);
      }
      const v = document.createElement("span");
      v.className = "tt-value";
      v.textContent = value;
      const l = document.createElement("span");
      l.className = "tt-label";
      l.textContent = label;
      row.append(v, l);
      tip.appendChild(row);
    });
    tip.hidden = false;
    let x, y;
    if (evt.type === "focus") {
      const r = evt.target.getBoundingClientRect();
      x = r.right + 8; y = r.top;
    } else {
      x = evt.clientX + 14; y = evt.clientY + 14;
    }
    const w = tip.offsetWidth, h = tip.offsetHeight;
    if (x + w > innerWidth - 8) x = innerWidth - w - 8;
    if (y + h > innerHeight - 8) y = y - h - 28;
    tip.style.left = x + "px";
    tip.style.top = y + "px";
  }
  const hideTip = () => { tip.hidden = true; };
  function hoverable(g, rows, label) {
    g.setAttribute("class", "hit");
    g.setAttribute("tabindex", "0");
    g.setAttribute("role", "img");
    g.setAttribute("aria-label", label);
    g.addEventListener("pointermove", (e) => showTip(e, rows));
    g.addEventListener("pointerleave", hideTip);
    g.addEventListener("focus", (e) => showTip(e, rows));
    g.addEventListener("blur", hideTip);
  }

  /* ---------- filters ---------- */
  const fChannel = document.getElementById("f-channel");
  const fCategory = document.getElementById("f-category");
  D.channels.forEach((c, i) => fChannel.add(new Option(c, i)));
  D.categories.forEach((c, i) => fCategory.add(new Option(c, i)));

  function slice() {
    const ch = fChannel.value === "" ? null : +fChannel.value;
    const cat = fCategory.value === "" ? null : +fCategory.value;
    const keep = (r) => (ch === null || r[2] === ch) && (cat === null || r[1] === cat);
    return { returns: D.returns.filter(keep), orders: D.orders.filter(keep), cat };
  }

  /* ---------- aggregate ---------- */
  function aggregate({ returns, orders }) {
    const n = returns.length;
    const sum = (f) => returns.reduce((a, r) => a + f(r), 0);
    const total = (r) => r[4] + r[5] + r[6] + r[7];
    const orderCount = orders.reduce((a, o) => a + o[3], 0);
    const steps = [4, 5, 6, 7].map((i) => sum((r) => r[i]) / n);
    const months = MONTHS.map((_, m) => {
      const rs = returns.filter((r) => r[0] === m);
      return { m, n: rs.length, avg: rs.reduce((a, r) => a + total(r), 0) / rs.length, insp: rs.reduce((a, r) => a + r[6], 0) / rs.length };
    });
    const reasons = D.reasons.map((name, i) => ({ name, share: (100 * returns.filter((r) => r[3] === i).length) / n }))
      .sort((a, b) => b.share - a.share);
    const buckets = BUCKETS.map((name, b) => {
      const rs = returns.filter((r) => {
        const t = total(r);
        return b === 0 ? t <= 7 : b === 1 ? t > 7 && t <= 14 : b === 2 ? t > 14 && t <= 21 : t > 21;
      });
      return { name, n: rs.length, avg: rs.length ? rs.reduce((a, r) => a + r[8], 0) / rs.length : 0 };
    });
    const rates = D.categories.map((name, i) => {
      const o = orders.filter((x) => x[1] === i).reduce((a, x) => a + x[3], 0);
      return { name, i, rate: o ? (100 * returns.filter((r) => r[1] === i).length) / o : null };
    }).filter((x) => x.rate !== null).sort((a, b) => b.rate - a.rate);
    return {
      n, orderCount,
      rate: (100 * n) / orderCount,
      avgTotal: sum(total) / n,
      over14: (100 * returns.filter((r) => total(r) > 14).length) / n,
      contacts: sum((r) => r[8]) / n,
      steps, months, reasons, buckets, rates,
    };
  }

  /* ---------- tiles ---------- */
  function renderTiles(a) {
    const box = document.getElementById("tiles");
    box.replaceChildren();
    [
      ["Retourenquote", fmt(a.rate) + " %", a.n.toLocaleString("de-DE") + " Retouren"],
      ["Ø Tage bis zur Erstattung", fmt(a.avgTotal), "Ziel ≤ 7 Tage"],
      ["Erstattung nach > 14 Tagen", fmt(a.over14, 0) + " %", "Anteil der Retouren"],
      ["Nachfragen je Retoure", fmt(a.contacts, 2), "„Wo bleibt mein Geld?“"],
    ].forEach(([label, value, note]) => {
      const t = document.createElement("div");
      t.className = "tile";
      const l = document.createElement("p"); l.className = "tile-label"; l.textContent = label;
      const v = document.createElement("p"); v.className = "tile-value"; v.textContent = value;
      const s = document.createElement("p"); s.className = "tile-note"; s.textContent = note;
      t.append(l, v, s);
      box.appendChild(t);
    });
  }

  /* ---------- 1: tall segmented bar ---------- */
  function renderSteps(a) {
    const host = document.getElementById("chart-steps");
    host.replaceChildren();
    const W = Math.max(280, host.clientWidth), H = 28;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "group", "aria-label": "Durchschnittliche Tage je Prozessschritt" }, host);
    const totalDays = a.steps.reduce((x, y) => x + y, 0);
    const gap = 2;
    let x = 0;
    a.steps.forEach((d, i) => {
      const w = (d / totalDays) * (W - gap * 3);
      const g = el("g", {}, svg);
      el("rect", { x, y: 0, width: w, height: H, rx: 4, fill: C(STEP_COLORS[i]), class: "mark" }, g);
      const label = `${fmt(d)} T · ${fmt((100 * d) / totalDays, 0)} %`;
      if (w > 120) text(g, x + 10, 18.5, label, { fill: i >= 2 ? "#0b0d12" : "#ffffff", "font-weight": 600, "font-size": 12.5 });
      hoverable(g, [[fmt(d) + " Tage", STEP_NAMES[i], C(STEP_COLORS[i])], [fmt((100 * d) / totalDays, 0) + " %", "der Gesamtdauer"]], `${STEP_NAMES[i]}: ${fmt(d)} Tage`);
      x += w + gap;
    });
    const legend = document.createElement("div");
    legend.className = "legend";
    STEP_NAMES.forEach((name, i) => {
      const s = document.createElement("span");
      const sw = document.createElement("i");
      sw.style.background = C(STEP_COLORS[i]);
      s.append(sw, document.createTextNode(name));
      legend.appendChild(s);
    });
    host.appendChild(legend);
  }

  /* ---------- 2: line chart ---------- */
  function renderMonths(a) {
    const host = document.getElementById("chart-months");
    host.replaceChildren();
    const W = Math.max(300, host.clientWidth), H = 260, L = 34, R = 56, T = 12, B = 28;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "group", "aria-label": "Durchschnittliche Tage bis zur Erstattung je Bestellmonat" }, host);
    const pts = a.months.filter((m) => m.n > 0);
    const yMax = niceMax(Math.max(20, ...pts.map((p) => p.avg)));
    const xs = (m) => L + (m / 11) * (W - L - R);
    const ys = (v) => T + (1 - v / yMax) * (H - T - B);
    const step = yMax <= 20 ? 5 : 10;
    for (let v = 0; v <= yMax; v += step) {
      el("line", { x1: L, x2: W - R, y1: ys(v), y2: ys(v), stroke: C("--grid"), "stroke-width": 1 }, svg);
      text(svg, L - 8, ys(v) + 4, String(v), { "text-anchor": "end", "font-size": 11.5, fill: C("--text-muted") });
    }
    MONTHS.forEach((m, i) => (W > 520 || i % 2 === 0) && text(svg, xs(i), H - 8, m, { "text-anchor": "middle", "font-size": 11.5, fill: C("--text-muted") }));
    // target line
    el("line", { x1: L, x2: W - R, y1: ys(7), y2: ys(7), stroke: C("--target"), "stroke-width": 1, "stroke-dasharray": "4 4", opacity: 0.55 }, svg);
    text(svg, W - R + 6, ys(7) + 4, "Ziel 7", { "font-size": 11.5, fill: C("--text-secondary") });
    const area = pts.map((p) => `${xs(p.m)},${ys(p.avg)}`).join(" ");
    el("polygon", { points: `${xs(pts[0].m)},${ys(0)} ${area} ${xs(pts[pts.length - 1].m)},${ys(0)}`, fill: C("--series-1"), opacity: 0.1 }, svg);
    el("polyline", { points: area, fill: "none", stroke: C("--series-1"), "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round" }, svg);
    const last = pts[pts.length - 1];
    el("circle", { cx: xs(last.m), cy: ys(last.avg), r: 4, fill: C("--series-1"), stroke: C("--surface-1"), "stroke-width": 2 }, svg);
    text(svg, xs(last.m) + 9, ys(last.avg) + 4, fmt(last.avg), { "font-size": 12, "font-weight": 600, fill: C("--text-primary") });

    // crosshair layer
    const cross = el("line", { y1: T, y2: H - B, stroke: C("--text-muted"), "stroke-width": 1, visibility: "hidden" }, svg);
    const dot = el("circle", { r: 4.5, fill: C("--series-1"), stroke: C("--surface-1"), "stroke-width": 2, visibility: "hidden" }, svg);
    const hit = el("rect", { x: L, y: T, width: W - L - R, height: H - T - B, fill: "transparent", tabindex: 0, role: "img", "aria-label": "Monatsverlauf, Werte in der Tabelle" }, svg);
    const at = (clientX) => {
      const box = svg.getBoundingClientRect();
      const px = ((clientX - box.left) / box.width) * W;
      return pts.reduce((best, p) => (Math.abs(xs(p.m) - px) < Math.abs(xs(best.m) - px) ? p : best), pts[0]);
    };
    const show = (e, p) => {
      cross.setAttribute("x1", xs(p.m)); cross.setAttribute("x2", xs(p.m)); cross.setAttribute("visibility", "visible");
      dot.setAttribute("cx", xs(p.m)); dot.setAttribute("cy", ys(p.avg)); dot.setAttribute("visibility", "visible");
      showTip(e, [[fmt(p.avg) + " Tage", "Ø bis Erstattung · " + MONTHS[p.m] + " 2026", C("--series-1")], [fmt(p.insp) + " Tage", "davon Warten auf Prüfung"], [p.n.toLocaleString("de-DE"), "Retouren"]]);
    };
    hit.addEventListener("pointermove", (e) => show(e, at(e.clientX)));
    hit.addEventListener("pointerleave", () => { hideTip(); cross.setAttribute("visibility", "hidden"); dot.setAttribute("visibility", "hidden"); });
  }

  /* ---------- horizontal bars ---------- */
  function renderHBars(hostId, items, opts) {
    const host = document.getElementById(hostId);
    host.replaceChildren();
    const W = Math.max(260, host.clientWidth);
    const stacked = W < 480; // narrow: label on its own line above the bar
    const rowH = stacked ? 48 : 34, barH = 18, valueW = 56;
    const labelW = stacked ? 0 : Math.min(opts.labelW, W * 0.45);
    const H = items.length * rowH;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "group", "aria-label": opts.aria }, host);
    const max = Math.max(...items.map((d) => d.v));
    const scale = (v) => (v / max) * (W - labelW - valueW);
    items.forEach((d, i) => {
      const y = i * rowH;
      const barY = stacked ? y + 22 : y + (rowH - barH) / 2;
      text(svg, 0, stacked ? y + 14 : y + rowH / 2 + 4, d.label, { "font-size": 12.5, fill: C("--text-primary") });
      const g = el("g", {}, svg);
      el("rect", { x: labelW, y, width: W - labelW, height: rowH, fill: "transparent" }, g);
      el("path", { d: barPath(labelW, barY, Math.max(2, scale(d.v)), barH, true), fill: C("--series-1"), class: "mark" }, g);
      text(g, labelW + scale(d.v) + 8, barY + barH / 2 + 4, opts.format(d.v), { "font-size": 12.5, "font-weight": 600, fill: C("--text-primary") });
      hoverable(g, [[opts.format(d.v), d.label, C("--series-1")]], `${d.label}: ${opts.format(d.v)}`);
    });
  }

  /* ---------- columns ---------- */
  function renderColumns(a) {
    const host = document.getElementById("chart-contacts");
    host.replaceChildren();
    const W = Math.max(280, host.clientWidth), H = 230, L = 8, B = 40, T = 22;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "group", "aria-label": "Nachfragen je Retoure nach Wartezeit" }, host);
    const items = a.buckets;
    const max = niceMax(Math.max(...items.map((d) => d.avg), 0.5));
    const band = (W - L * 2) / items.length;
    const colW = 24;
    const ys = (v) => T + (1 - v / max) * (H - T - B);
    el("line", { x1: L, x2: W - L, y1: ys(0), y2: ys(0), stroke: C("--grid"), "stroke-width": 1 }, svg);
    items.forEach((d, i) => {
      const cx = L + band * i + band / 2;
      const g = el("g", {}, svg);
      el("rect", { x: L + band * i, y: T, width: band, height: H - T - B, fill: "transparent" }, g);
      const h = ys(0) - ys(d.avg);
      if (h > 0) el("path", { d: barPath(cx - colW / 2, ys(d.avg), colW, h, false), fill: C("--series-1"), class: "mark" }, g);
      text(g, cx, ys(d.avg) - 7, fmt(d.avg, 2), { "text-anchor": "middle", "font-size": 12, "font-weight": 600, fill: C("--text-primary") });
      text(svg, cx, H - 20, d.name, { "text-anchor": "middle", "font-size": 11.5, fill: C("--text-secondary") });
      text(svg, cx, H - 5, d.n.toLocaleString("de-DE") + " Ret.", { "text-anchor": "middle", "font-size": 10.5, fill: C("--text-muted") });
      hoverable(g, [[fmt(d.avg, 2), "Nachfragen je Retoure", C("--series-1")], [d.n.toLocaleString("de-DE"), "Retouren mit Wartezeit " + d.name]], `${d.name}: ${fmt(d.avg, 2)} Nachfragen je Retoure`);
    });
  }

  /* ---------- table view ---------- */
  function renderTable(a) {
    const host = document.getElementById("table-view");
    host.replaceChildren();
    const make = (caption, head, rows) => {
      const t = document.createElement("table");
      t.className = "data-table";
      const cap = document.createElement("caption");
      cap.textContent = caption;
      cap.style.cssText = "text-align:left;padding:12px 14px 4px;font-weight:600;color:var(--ink)";
      t.appendChild(cap);
      const thead = t.createTHead().insertRow();
      head.forEach((h) => { const th = document.createElement("th"); th.scope = "col"; th.textContent = h; thead.appendChild(th); });
      const tb = t.createTBody();
      rows.forEach((r) => { const tr = tb.insertRow(); r.forEach((c) => { tr.insertCell().textContent = c; }); });
      host.appendChild(t);
    };
    make("Prozessschritte", ["Schritt", "Ø Tage"], a.steps.map((d, i) => [STEP_NAMES[i], fmt(d)]));
    make("Verlauf nach Bestellmonat", ["Monat", "Retouren", "Ø Tage bis Erstattung", "Ø Warten auf Prüfung"],
      a.months.filter((m) => m.n).map((m) => [MONTHS[m.m] + " 2026", m.n.toLocaleString("de-DE"), fmt(m.avg), fmt(m.insp)]));
    make("Retourengründe", ["Grund", "Anteil"], a.reasons.map((r) => [r.name, fmt(r.share) + " %"]));
    make("Nachfragen nach Wartezeit", ["Wartezeit", "Retouren", "Nachfragen je Retoure"], a.buckets.map((b) => [b.name, b.n.toLocaleString("de-DE"), fmt(b.avg, 2)]));
    make("Retourenquote nach Kategorie", ["Kategorie", "Quote"], a.rates.map((r) => [r.name, fmt(r.rate) + " %"]));
  }

  /* ---------- render all ---------- */
  function render() {
    const dash = document.getElementById("dashboard");
    const s = slice();
    if (!s.returns.length) return;
    const a = aggregate(s);
    renderTiles(a);
    renderSteps(a);
    renderMonths(a);
    renderHBars("chart-reasons", a.reasons.map((r) => ({ label: r.name, v: r.share })), { labelW: 200, width: 440, aria: "Retourengründe in Prozent", format: (v) => fmt(v) + " %" });
    renderColumns(a);
    renderHBars("chart-rate", a.rates.map((r) => ({ label: r.name, v: r.rate })), { labelW: 140, width: 900, aria: "Retourenquote nach Kategorie", format: (v) => fmt(v) + " %" });
    renderTable(a);
    dash.dataset.ready = "true";
  }
  fChannel.addEventListener("change", render);
  fCategory.addEventListener("change", render);
  render();
  let rt;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(render, 150); });

  /* ---------- table of contents: active section ---------- */
  const tocLinks = [...document.querySelectorAll(".toc a")];
  if ("IntersectionObserver" in window && tocLinks.length) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) tocLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + e.target.id));
      });
    }, { rootMargin: "-30% 0px -60% 0px" });
    tocLinks.forEach((a) => { const t = document.querySelector(a.getAttribute("href")); if (t) spy.observe(t); });
  }
})();
