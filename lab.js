/* lab.js — interactive layer of the portfolio:
   1. Live event-flow simulation of ShopClass in the hero (SVG, no library)
   2. Live GitHub data (languages, last push) with a static fallback
   3. Project tabs (architecture / code) with syntax highlighting
   4. Command palette (Ctrl/Cmd + K)
   5. Small touches: header over dark hero, scroll progress, counters */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const NS = "http://www.w3.org/2000/svg";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lang = () => (window.i18n && window.i18n.lang) || "de";
  const svgEl = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ------------------------------------------------------------------ texts */
  const L = {
    de: {
      idle: "bereit", running: "läuft …", done: "fertig",
      req: "POST /v1/checkout · Idempotency-Key k_7f3a",
      http: "leitet weiter an checkout (HTTP, Session geprüft)",
      webhook: "Webhook payment.captured vom Zahlungsanbieter",
      dup: "derselbe Webhook kommt ein zweites Mal",
      dupok: "gleicher Key, gleicher Inhalt → gespeicherte Antwort, keine zweite Buchung ✓",
      fraudrule: "Regel: 5. Bestellung in 1 Stunde → zur Prüfung",
      held: "Bestellung angehalten, keine Zahlung angefordert. Ein Admin entscheidet in der Prüfqueue.",
      mail: "E-Mail mit Rechnung an den Kunden in der Warteschlange",
      paid: "Bestellung bezahlt · Saga abgeschlossen ✓",
      metric: "Metriken aktualisiert",
    },
    en: {
      idle: "ready", running: "running …", done: "done",
      req: "POST /v1/checkout · Idempotency-Key k_7f3a",
      http: "forwards to checkout (HTTP, session verified)",
      webhook: "webhook payment.captured from the payment provider",
      dup: "the same webhook arrives a second time",
      dupok: "same key, same body → stored response, no second charge ✓",
      fraudrule: "rule: 5th order within 1 hour → review",
      held: "order held, no payment requested. An admin decides in the review queue.",
      mail: "invoice email to the customer queued",
      paid: "order paid · saga complete ✓",
      metric: "metrics updated",
    },
    sq: {
      idle: "gati", running: "në ekzekutim …", done: "përfundoi",
      req: "POST /v1/checkout · Idempotency-Key k_7f3a",
      http: "e përcjell te checkout (HTTP, sesioni i verifikuar)",
      webhook: "webhook payment.captured nga ofruesi i pagesave",
      dup: "i njëjti webhook vjen për herë të dytë",
      dupok: "i njëjti çelës, e njëjta përmbajtje → përgjigje e ruajtur, pa pagesë të dytë ✓",
      fraudrule: "rregull: porosia e 5-të brenda 1 ore → për kontroll",
      held: "porosia u ndal, nuk u kërkua pagesë. Një admin vendos në radhën e kontrollit.",
      mail: "email me faturë për klientin në radhë",
      paid: "porosia u pagua · saga përfundoi ✓",
      metric: "metrikat u përditësuan",
    },
  };
  const t = (k) => (L[lang()] || L.de)[k];

  /* ============================================================ 1. LAB SIM */
  const NODES = [
    { id: "gateway", label: "gateway" }, { id: "checkout", label: "checkout" }, { id: "orders", label: "orders" },
    { id: "payments", label: "payments" }, { id: "invoicing", label: "invoicing" },
    { id: "inventory", label: "inventory" }, { id: "fraud", label: "fraud" }, { id: "fulfilment", label: "fulfilment" },
    { id: "notifications", label: "notifications" }, { id: "analytics", label: "analytics" },
  ];
  const COLORS = { ev: "#8ea2ff", ok: "#4fd1a1", warn: "#fbbf24", http: "#e6e9f2" };
  const svg = $("#lab-svg"), stage = $("#lab-stage"), logEl = $("#lab-log"), stateEl = $("#lab-state");
  let pos = {}, layer = null, vertical = false, W = 0, H = 0, busY = 0, busX = 0, running = false, t0 = 0, runId = 0;

  function layout() {
    if (!svg) return;
    W = stage.clientWidth; H = stage.clientHeight;
    vertical = W < 520;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.innerHTML = "";
    const defs = svgEl("defs", {}, svg);
    const g = svgEl("linearGradient", vertical
      ? { id: "busg", gradientUnits: "userSpaceOnUse", x1: W / 2, x2: W / 2, y1: 14, y2: H - 14 }
      : { id: "busg", gradientUnits: "userSpaceOnUse", x1: 10, x2: W - 10, y1: H / 2, y2: H / 2 }, defs);
    svgEl("stop", { offset: "0", "stop-color": "#2346e0", "stop-opacity": ".25" }, g);
    svgEl("stop", { offset: ".5", "stop-color": "#7f95ff", "stop-opacity": ".9" }, g);
    svgEl("stop", { offset: "1", "stop-color": "#2346e0", "stop-opacity": ".25" }, g);
    const nw = vertical ? Math.min(128, W * 0.36) : Math.min(118, (W - 40) / 5 - 12), nh = 34;
    const pad = vertical ? 30 : 16 + nw / 2;
    const half = 5;
    if (vertical) {
      busX = W / 2;
      svgEl("line", { x1: busX, x2: busX, y1: 14, y2: H - 14, class: "lab-bus", stroke: "url(#busg)" }, svg);
      svgEl("line", { x1: busX, x2: busX, y1: 14, y2: H - 14, class: "lab-bus-flow" }, svg);
    } else {
      busY = H / 2;
      svgEl("line", { x1: 10, x2: W - 10, y1: busY, y2: busY, class: "lab-bus", stroke: "url(#busg)" }, svg);
      svgEl("line", { x1: 10, x2: W - 10, y1: busY, y2: busY, class: "lab-bus-flow" }, svg);
    }
    const busLabel = svgEl("text", vertical ? { x: busX, y: H - 4, class: "lab-buslabel", "text-anchor": "middle" } : { x: 14, y: busY - 10, class: "lab-buslabel" }, svg);
    busLabel.textContent = "kafka";
    pos = {};
    NODES.forEach((n, i) => {
      const row = i < half ? 0 : 1, col = i % half;
      let cx, cy;
      if (vertical) { cx = row === 0 ? busX - (W * 0.27) : busX + (W * 0.27); cy = pad + 10 + col * ((H - 2 * pad - 20) / (half - 1)); }
      else { cx = pad + col * ((W - 2 * pad) / (half - 1)); cy = row === 0 ? H * 0.2 : H * 0.8; }
      const anchor = vertical ? { x: busX, y: cy } : { x: cx, y: busY };
      const edge = vertical ? { x: row === 0 ? cx + nw / 2 : cx - nw / 2, y: cy } : { x: cx, y: row === 0 ? cy + nh / 2 : cy - nh / 2 };
      svgEl("line", { x1: edge.x, y1: edge.y, x2: anchor.x, y2: anchor.y, class: "lab-stub" }, svg);
      const gN = svgEl("g", { class: "lab-node", "data-id": n.id }, svg);
      svgEl("rect", { x: cx - nw / 2, y: cy - nh / 2, width: nw, height: nh, rx: 9 }, gN);
      svgEl("circle", { cx: cx - nw / 2 + 12, cy, r: 3.5, class: "lab-led" }, gN);
      const tx = svgEl("text", { x: cx + 6, y: cy + 4.5, "text-anchor": "middle" }, gN);
      tx.textContent = n.label;
      pos[n.id] = { cx, cy, anchor, edge };
    });
    layer = svgEl("g", { class: "lab-layer" }, svg);
  }

  function flash(id, cls = "hot", ms = 900) {
    const n = svg && svg.querySelector(`.lab-node[data-id="${id}"]`);
    if (!n) return;
    n.classList.add(cls);
    setTimeout(() => n.classList.remove(cls), ms);
  }

  function travel(from, to, label, color, dur = 900, direct = false) {
    if (!layer || !pos[from] || !pos[to]) return Promise.resolve();
    const a = pos[from], b = pos[to];
    const pts = direct ? [[a.cx, a.cy], [b.cx, b.cy]] : [[a.edge.x, a.edge.y], [a.anchor.x, a.anchor.y], [b.anchor.x, b.anchor.y], [b.edge.x, b.edge.y]];
    flash(from, "send", 700);
    if (!direct) document.dispatchEvent(new CustomEvent("lab:travel", { detail: { color } }));
    if (reduced) { flash(to); return sleep(650); }
    const segs = []; let total = 0;
    for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(d); total += d; }
    const trail = direct ? svgEl("line", { x1: a.cx, y1: a.cy, x2: b.cx, y2: b.cy, class: "lab-http" }, layer) : null;
    const dot = svgEl("circle", { r: 5, fill: color, class: "lab-dot" }, layer);
    const halo = svgEl("circle", { r: 11, fill: color, opacity: 0.18 }, layer);
    const chip = svgEl("g", { class: "lab-chip" }, layer);
    const chipText = svgEl("text", { "text-anchor": "middle" }, chip);
    chipText.textContent = label;
    const tw = Math.max(40, label.length * 6.6 + 14);
    const chipBg = svgEl("rect", { width: tw, height: 20, rx: 10, x: -tw / 2, y: -26 }, chip);
    chip.insertBefore(chipBg, chipText);
    chipText.setAttribute("y", -12);
    chipBg.setAttribute("stroke", color);
    return new Promise((resolve) => {
      const start = performance.now();
      const step = (now) => {
        let k = Math.min(1, (now - start) / dur);
        const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
        let dist = e * total, i = 0;
        while (i < segs.length - 1 && dist > segs[i]) { dist -= segs[i]; i++; }
        const f = segs[i] ? dist / segs[i] : 0;
        const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f;
        dot.setAttribute("cx", x); dot.setAttribute("cy", y); halo.setAttribute("cx", x); halo.setAttribute("cy", y);
        const cxClamp = Math.max(tw / 2 + 4, Math.min(W - tw / 2 - 4, x));
        chip.setAttribute("transform", `translate(${cxClamp},${Math.max(30, y)})`);
        if (k < 1) requestAnimationFrame(step);
        else { dot.remove(); halo.remove(); chip.remove(); if (trail) trail.remove(); flash(to); resolve(); }
      };
      requestAnimationFrame(step);
    });
  }

  function log(service, msg, kind = "ev") {
    if (!logEl) return;
    const ms = Math.max(0, performance.now() - t0);
    const li = document.createElement("li");
    li.className = "lab-line lab-" + kind;
    const time = document.createElement("span"); time.className = "lab-time";
    time.textContent = (ms / 1000).toFixed(3).padStart(6, "0") + "s";
    const svc = document.createElement("span"); svc.className = "lab-svc"; svc.textContent = service;
    const m = document.createElement("span"); m.className = "lab-msg"; m.textContent = msg;
    li.append(time, svc, m);
    logEl.appendChild(li);
    while (logEl.children.length > 40) logEl.firstChild.remove();
    logEl.scrollTop = logEl.scrollHeight;
  }

  const SCENARIOS = {
    async order(id) {
      log("client", t("req"), "http");
      await travel("gateway", "checkout", "HTTP", COLORS.http, 700, true); if (id !== runId) return;
      log("gateway", t("http"), "http");
      log("checkout", "→ CheckoutStarted");
      await travel("checkout", "orders", "CheckoutStarted", COLORS.ev); if (id !== runId) return;
      log("orders", "→ OrderPlaced  (inventory, fraud)");
      await Promise.all([travel("orders", "inventory", "OrderPlaced", COLORS.ev), travel("orders", "fraud", "OrderPlaced", COLORS.ev, 1000)]); if (id !== runId) return;
      log("inventory", "→ StockReserved");
      log("fraud", "→ FraudAllowed");
      await Promise.all([travel("inventory", "orders", "StockReserved", COLORS.ev), travel("fraud", "orders", "FraudAllowed", COLORS.ev, 1000)]); if (id !== runId) return;
      log("orders", "→ PaymentRequested");
      await travel("orders", "payments", "PaymentRequested", COLORS.ev); if (id !== runId) return;
      log("payments", t("webhook"), "http");
      return "paid";
    },
    async after(id) {
      log("payments", "→ PaymentCaptured  (orders, inventory)");
      await Promise.all([travel("payments", "orders", "PaymentCaptured", COLORS.ev), travel("payments", "inventory", "PaymentCaptured", COLORS.ev, 1000)]); if (id !== runId) return;
      log("inventory", "→ StockConfirmed");
      await travel("inventory", "orders", "StockConfirmed", COLORS.ev); if (id !== runId) return;
      log("orders", "→ OrderPaid  (invoicing, fulfilment, analytics)", "ok");
      await Promise.all([travel("orders", "invoicing", "OrderPaid", COLORS.ok), travel("orders", "fulfilment", "OrderPaid", COLORS.ok, 1000), travel("orders", "analytics", "OrderPaid", COLORS.ok, 1100)]); if (id !== runId) return;
      log("invoicing", "→ InvoiceIssued");
      await travel("invoicing", "notifications", "InvoiceIssued", COLORS.ok); if (id !== runId) return;
      log("notifications", t("mail"), "ok");
      log("orders", t("paid"), "ok");
    },
  };

  async function run(kind) {
    if (!svg) return;
    const id = ++runId;
    running = true;
    $$(".lab-btn").forEach((b) => b.classList.toggle("on", b.dataset.scenario === kind));
    if (logEl) logEl.innerHTML = "";
    if (layer) layer.innerHTML = "";
    t0 = performance.now();
    stateEl.textContent = t("running"); stateEl.classList.add("busy");
    if (kind === "fraud") {
      log("client", t("req"), "http");
      await travel("gateway", "checkout", "HTTP", COLORS.http, 700, true); if (id !== runId) return;
      log("checkout", "→ CheckoutStarted");
      await travel("checkout", "orders", "CheckoutStarted", COLORS.ev); if (id !== runId) return;
      log("orders", "→ OrderPlaced  (inventory, fraud)");
      await Promise.all([travel("orders", "inventory", "OrderPlaced", COLORS.ev), travel("orders", "fraud", "OrderPlaced", COLORS.ev, 1000)]); if (id !== runId) return;
      log("fraud", t("fraudrule"), "warn");
      log("fraud", "→ FraudReviewRequired", "warn");
      await travel("fraud", "orders", "FraudReviewRequired", COLORS.warn); if (id !== runId) return;
      flash("orders", "held", 2600);
      log("orders", t("held"), "warn");
    } else {
      const r = await SCENARIOS.order(id); if (id !== runId || r !== "paid") return;
      if (kind === "duplicate") {
        await SCENARIOS.after(id); if (id !== runId) return;
        await sleep(500);
        log("payments", t("dup"), "warn");
        flash("payments", "dup", 1800);
        await sleep(900); if (id !== runId) return;
        log("payments", t("dupok"), "ok");
      } else {
        await SCENARIOS.after(id); if (id !== runId) return;
      }
    }
    if (id === runId) { running = false; stateEl.textContent = t("done"); stateEl.classList.remove("busy"); }
  }

  let ambient = null;
  function startAmbient() {
    if (reduced || ambient) return;
    ambient = setInterval(() => {
      if (running || document.hidden) return;
      const from = NODES[Math.floor(Math.random() * 9)].id;
      if (from === "analytics") return;
      travel(from, "analytics", "metrics", "#5b6478", 1400);
    }, 2600);
  }

  if (svg) {
    layout();
    let rt;
    let lastW = stage.clientWidth, lastH = stage.clientHeight;
    new ResizeObserver(() => {
      if (Math.abs(stage.clientWidth - lastW) < 4 && Math.abs(stage.clientHeight - lastH) < 4) return;
      lastW = stage.clientWidth; lastH = stage.clientHeight;
      clearTimeout(rt); rt = setTimeout(() => { const wasRunning = running; runId++; running = false; layout(); if (wasRunning) { stateEl.textContent = t("idle"); stateEl.classList.remove("busy"); } }, 120);
    }).observe(stage);
    $$(".lab-btn").forEach((b) => b.addEventListener("click", () => run(b.dataset.scenario)));
    document.addEventListener("keydown", (e) => {
      if (e.target.closest("input, textarea, select, dialog") || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = { "1": "order", "2": "duplicate", "3": "fraud" }[e.key];
      const r = $("#top").getBoundingClientRect();
      if (k && r.bottom > 0 && r.top < innerHeight) run(k);
    });
    // Autoplay once the lab is on screen. Checked on load and on scroll (no IntersectionObserver dependency).
    let autoplayed = false;
    const tryAutoplay = () => {
      if (autoplayed) return;
      const r = stage.getBoundingClientRect();
      if (r.top < innerHeight * 0.8 && r.bottom > innerHeight * 0.2) {
        autoplayed = true;
        removeEventListener("scroll", tryAutoplay);
        setTimeout(() => { if (!running) run("order"); }, 900);
        startAmbient();
      }
    };
    addEventListener("scroll", tryAutoplay, { passive: true });
    setTimeout(tryAutoplay, 300);
  }

  /* ======================================================= 2. GITHUB LIVE */
  const REPOS = ["pantreg-go-kafka-event-driven-microservices-platform", "mitte-marketplace", "data-analyst-agent", "ecommerce-app"];
  const FALLBACK = {
    "pantreg-go-kafka-event-driven-microservices-platform": { pushed: "2026-12-05", langs: { Go: 1186139, TypeScript: 774262, CSS: 220412, JavaScript: 61251, PowerShell: 50153, Python: 21989, PLpgSQL: 11908, Dockerfile: 7881, Swift: 2363 } },
    "mitte-marketplace": { pushed: "2026-11-05", langs: { Go: 843337, JavaScript: 424080, CSS: 232858, HTML: 29322, PLpgSQL: 6146, Dockerfile: 1985, PowerShell: 1905, Makefile: 245 } },
    "data-analyst-agent": { pushed: "2026-11-17", langs: { Python: 133747, JavaScript: 39088, CSS: 24138, HTML: 13964, Dockerfile: 455, Makefile: 211 } },
    "ecommerce-app": { pushed: "2025-09-15", langs: { TypeScript: 1461658, EJS: 85930, SCSS: 8117, JavaScript: 6155, Shell: 3953, Dockerfile: 3948, Groovy: 1612, HTML: 340 } },
  };
  // Validated categorical palette (fixed order); everything else folds into "Other".
  const LANG_ORDER = ["Go", "TypeScript", "JavaScript", "Python", "CSS"];
  const LANG_COL = { Go: "#2a78d6", TypeScript: "#eb6834", JavaScript: "#1baf7a", Python: "#eda100", CSS: "#e87ba4", Other: "#a3a9b8" };
  const LT = {
    de: { other: "Andere", live: "Sprachen über alle Repositories · live von GitHub", stat: "Sprachen über alle Repositories · Stand Dezember 2026", ago: (d) => d === 0 ? "heute aktualisiert" : d === 1 ? "gestern aktualisiert" : `vor ${d} Tagen aktualisiert`, size: "Code" },
    en: { other: "Other", live: "Languages across all repositories · live from GitHub", stat: "Languages across all repositories · as of December 2026", ago: (d) => d === 0 ? "updated today" : d === 1 ? "updated yesterday" : `updated ${d} days ago`, size: "code" },
    sq: { other: "Të tjera", live: "Gjuhët në të gjitha repository-t · drejtpërdrejt nga GitHub", stat: "Gjuhët në të gjitha repository-t · gjendja dhjetor 2026", ago: (d) => d === 0 ? "përditësuar sot" : d === 1 ? "përditësuar dje" : `përditësuar para ${d} ditësh`, size: "kod" },
  };
  const lt = () => LT[lang()] || LT.de;
  let GH = JSON.parse(JSON.stringify(FALLBACK)), ghLive = false;
  const fmtMB = (b) => (b / 1e6).toLocaleString(lang() === "en" ? "en-US" : "de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " MB";
  const fold = (langs) => {
    const out = {}; let other = 0;
    for (const [k, v] of Object.entries(langs)) { if (LANG_ORDER.includes(k)) out[k] = (out[k] || 0) + v; else other += v; }
    if (other) out.Other = other;
    return out;
  };
  function barHTML(langs, legend) {
    const f = fold(langs), total = Object.values(f).reduce((a, b) => a + b, 0);
    const keys = [...LANG_ORDER, "Other"].filter((k) => f[k]);
    const name = (k) => (k === "Other" ? lt().other : k);
    const bar = keys.map((k) => `<i style="width:${((100 * f[k]) / total).toFixed(2)}%;background:${LANG_COL[k]}" title="${name(k)} ${Math.round((100 * f[k]) / total)} %"></i>`).join("");
    const leg = legend ? keys.map((k) => `<span><i style="background:${LANG_COL[k]}"></i>${name(k)} <b>${Math.round((100 * f[k]) / total)} %</b></span>`).join("") : "";
    return { bar, leg, total };
  }
  function renderGH() {
    const all = {};
    REPOS.forEach((r) => { for (const [k, v] of Object.entries(GH[r].langs)) all[k] = (all[k] || 0) + v; });
    const { bar, leg, total } = barHTML(all, true);
    const lb = $("#langbar"); if (lb) lb.innerHTML = bar;
    const lg = $("#langlegend"); if (lg) lg.innerHTML = leg;
    const mc = $("#m-code"); if (mc) mc.textContent = fmtMB(total);
    const ln = $("#langnote"); if (ln) ln.textContent = ghLive ? lt().live : lt().stat;
    const ld = $("#live-dot"); if (ld) ld.classList.toggle("on", ghLive);
    $$(".repo-live").forEach((el) => {
      const d = GH[el.dataset.repo]; if (!d) return;
      const b = barHTML(d.langs, false);
      const days = Math.max(0, Math.floor((Date.now() - new Date(d.pushed + (d.pushed.length === 10 ? "T12:00:00" : "")).getTime()) / 864e5));
      const f = fold(d.langs), top = [...LANG_ORDER, "Other"].filter((k) => f[k]).sort((a, c) => f[c] - f[a]).slice(0, 3);
      el.innerHTML = `<div class="minibar">${b.bar}</div><p class="repo-meta"><span>${top.map((k) => `<i style="background:${LANG_COL[k]}"></i>${k === "Other" ? lt().other : k} ${Math.round((100 * f[k]) / b.total)} %`).join("</span><span>")}</span></p><p class="repo-meta muted">${lt().ago(days)} · ${fmtMB(b.total)} ${lt().size}</p>`;
    });
  }
  async function loadGH() {
    try {
      const cached = sessionStorage.getItem("gh-cache-v1");
      if (cached) { const c = JSON.parse(cached); if (Date.now() - c.at < 36e5) { GH = c.data; ghLive = true; return renderGH(); } }
    } catch (e) { /* ignore */ }
    try {
      const ctl = new AbortController(); setTimeout(() => ctl.abort(), 6000);
      const list = await fetch("https://api.github.com/users/engjellm2000/repos?per_page=100", { signal: ctl.signal }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
      const next = JSON.parse(JSON.stringify(FALLBACK));
      await Promise.all(REPOS.map(async (name) => {
        const meta = list.find((x) => x.name === name);
        if (meta) next[name].pushed = meta.pushed_at;
        const langs = await fetch(`https://api.github.com/repos/engjellm2000/${name}/languages`, { signal: ctl.signal }).then((r) => (r.ok ? r.json() : null));
        if (langs && Object.keys(langs).length) next[name].langs = langs;
      }));
      GH = next; ghLive = true;
      try { sessionStorage.setItem("gh-cache-v1", JSON.stringify({ at: Date.now(), data: GH })); } catch (e) { /* ignore */ }
    } catch (e) { ghLive = false; }
    renderGH();
  }
  renderGH();
  loadGH();

  /* =========================================================== 3. TABS */
  let hljsDone = false;
  function highlight() {
    if (hljsDone || !window.hljs) return;
    hljsDone = true;
    $$(".codecard code").forEach((c) => window.hljs.highlightElement(c));
  }
  $$(".ptabs").forEach((tl) => {
    const tabs = $$(".ptab", tl);
    const select = (tab) => {
      tabs.forEach((x) => {
        const on = x === tab;
        x.setAttribute("aria-selected", String(on));
        x.tabIndex = on ? 0 : -1;
        document.getElementById(x.getAttribute("aria-controls")).hidden = !on;
      });
      if (tab.id.endsWith("code")) highlight();
    };
    tabs.forEach((x, i) => {
      x.tabIndex = i === 0 ? 0 : -1;
      x.addEventListener("click", () => select(x));
      x.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        const n = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
        n.focus(); select(n);
      });
    });
  });

  /* ============================================== 4. COMMAND PALETTE */
  const CV = { de: "cv/pdf/Engjell-Mustafa-Lebenslauf-DE.pdf", en: "cv/pdf/Engjell-Mustafa-CV-EN.pdf", sq: "cv/pdf/Engjell-Mustafa-CV-SQ.pdf" };
  const CL = {
    de: { go: "Gehe zu", open: "Öffnen", dl: "Download", act: "Aktion", work: "Projekte", skills: "Kompetenzen", about: "Über mich", contact: "Kontakt", case: "Retouren-Fallstudie (Business-Analyse)", cvde: "Lebenslauf Deutsch", cven: "Lebenslauf Englisch", cvsq: "Lebenslauf Albanisch", cvba: "Lebenslauf Business Analyst", mail: "E-Mail-Adresse kopieren", copied: "Kopiert: engjellm2000@gmail.com", sim: "Bestellung im Live-System simulieren", thesis: "Bachelorarbeit: Dienstleistungs-Marktplatz", lang: "Sprache", none: "Nichts gefunden" },
    en: { go: "Go to", open: "Open", dl: "Download", act: "Action", work: "Projects", skills: "Skills", about: "About", contact: "Contact", case: "Returns case study (business analysis)", cvde: "CV German", cven: "CV English", cvsq: "CV Albanian", cvba: "CV Business Analyst", mail: "Copy email address", copied: "Copied: engjellm2000@gmail.com", sim: "Simulate an order in the live system", thesis: "Bachelor thesis: services marketplace", lang: "Language", none: "Nothing found" },
    sq: { go: "Shko te", open: "Hap", dl: "Shkarko", act: "Veprim", work: "Projektet", skills: "Aftësitë", about: "Rreth meje", contact: "Kontakti", case: "Studimi i kthimeve (analizë biznesi)", cvde: "CV në gjermanisht", cven: "CV në anglisht", cvsq: "CV në shqip", cvba: "CV Business Analyst", mail: "Kopjo adresën e emailit", copied: "U kopjua: engjellm2000@gmail.com", sim: "Simulo një porosi në sistemin live", thesis: "Punimi i diplomës: treg shërbimesh", lang: "Gjuha", none: "Asgjë nuk u gjet" },
  };
  const cl = () => CL[lang()] || CL.de;
  const dlg = $("#cmd"), q = $("#cmd-q"), list = $("#cmd-list");
  let items = [], sel = 0;
  function buildItems() {
    const c = cl();
    const go = (hash) => () => { location.hash = hash; };
    const open = (url) => () => window.open(url, "_blank", "noopener");
    return [
      { g: c.go, l: c.work, k: "projects work", run: go("#work") },
      { g: c.go, l: "ShopClass", k: "kafka go microservices", run: go("#shopclass") },
      { g: c.go, l: "MITTE", k: "stripe marketplace", run: go("#mitte") },
      { g: c.go, l: "BI Agent", k: "python duckdb analytics", run: go("#bi-agent") },
      { g: c.go, l: c.thesis, k: "thesis rabbitmq node", run: go("#thesis") },
      { g: c.go, l: c.case, k: "bpmn business analyst retouren returns", run: () => { location.href = "projects/retouren/"; } },
      { g: c.go, l: c.skills, k: "skills", run: go("#skills") },
      { g: c.go, l: c.about, k: "about", run: go("#about") },
      { g: c.go, l: c.contact, k: "contact email", run: go("#contact") },
      { g: c.dl, l: c.cvde, k: "cv resume lebenslauf pdf", run: open(CV.de) },
      { g: c.dl, l: c.cven, k: "cv resume pdf english", run: open(CV.en) },
      { g: c.dl, l: c.cvsq, k: "cv resume pdf shqip", run: open(CV.sq) },
      { g: c.dl, l: c.cvba, k: "cv business analyst pdf", run: open("cv/pdf/Engjell-Mustafa-Business-Analyst-" + (lang() === "de" ? "DE" : lang() === "sq" ? "SQ" : "EN") + ".pdf") },
      { g: c.act, l: c.sim, k: "demo simulation order kafka", run: () => { location.hash = "#top"; setTimeout(() => run("order"), 400); } },
      { g: c.act, l: c.mail, k: "email mail copy", run: async () => { try { await navigator.clipboard.writeText("engjellm2000@gmail.com"); toast(c.copied); } catch (e) { location.href = "mailto:engjellm2000@gmail.com"; } } },
      { g: c.open, l: "GitHub", k: "github code repos", run: open("https://github.com/engjellm2000") },
      { g: c.open, l: "LinkedIn", k: "linkedin", run: open("https://www.linkedin.com/in/engjell-mustafa") },
      { g: c.lang, l: "Deutsch", k: "german language sprache", run: () => window.i18n.set("de") },
      { g: c.lang, l: "English", k: "english language", run: () => window.i18n.set("en") },
      { g: c.lang, l: "Shqip", k: "albanian language gjuha", run: () => window.i18n.set("sq") },
    ];
  }
  function renderList() {
    const term = q.value.trim().toLowerCase();
    items = buildItems().filter((it) => !term || (it.l + " " + it.k + " " + it.g).toLowerCase().includes(term));
    sel = Math.min(sel, Math.max(0, items.length - 1));
    list.innerHTML = "";
    if (!items.length) { const li = document.createElement("li"); li.className = "cmd-empty"; li.textContent = cl().none; list.appendChild(li); return; }
    items.forEach((it, i) => {
      const li = document.createElement("li");
      li.setAttribute("role", "option"); li.id = "cmd-o" + i;
      li.setAttribute("aria-selected", String(i === sel));
      const g = document.createElement("span"); g.className = "cmd-g"; g.textContent = it.g;
      const l = document.createElement("span"); l.textContent = it.l;
      li.append(g, l);
      li.addEventListener("mousemove", () => { if (sel !== i) { sel = i; renderList(); } });
      li.addEventListener("click", () => choose(i));
      list.appendChild(li);
    });
    q.setAttribute("aria-activedescendant", "cmd-o" + sel);
    const cur = list.children[sel]; if (cur) cur.scrollIntoView({ block: "nearest" });
  }
  function choose(i) { const it = items[i]; if (!it) return; dlg.close(); it.run(); }
  function openCmd() { if (!dlg || dlg.open) return; q.value = ""; sel = 0; renderList(); dlg.showModal(); q.focus(); }
  if (dlg) {
    $("#cmd-open").addEventListener("click", openCmd);
    const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    $("#cmd-kbd").textContent = mac ? "⌘K" : "Strg K";
    if (!mac && lang() !== "de") $("#cmd-kbd").textContent = "Ctrl K";
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); dlg.open ? dlg.close() : openCmd(); }
    });
    q.addEventListener("input", () => { sel = 0; renderList(); });
    q.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); sel = (sel + 1) % Math.max(1, items.length); renderList(); }
      if (e.key === "ArrowUp") { e.preventDefault(); sel = (sel - 1 + items.length) % Math.max(1, items.length); renderList(); }
      if (e.key === "Enter") { e.preventDefault(); choose(sel); }
    });
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  }
  function toast(msg) {
    let el = $(".toast");
    if (!el) { el = document.createElement("div"); el.className = "toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
    el.textContent = msg; el.classList.add("on");
    clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("on"), 2200);
  }

  /* ========================================================= 5. TOUCHES */
  const header = $("#site-header"), hero = $("#top"), bar = $("#progress-bar");
  const onScroll = () => {
    if (hero && header) header.classList.toggle("on-dark", hero.getBoundingClientRect().bottom > header.offsetHeight);
    if (!bar) return;
    const h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`;
  };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  // count-up
  const counters = $$(".count");
  if (!reduced && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((ens) => ens.forEach((en) => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      const el = en.target, to = +el.dataset.to, t1 = performance.now();
      const tick = (now) => { const k = Math.min(1, (now - t1) / 900); el.textContent = Math.round(to * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }), { threshold: 0.6 });
    counters.forEach((c) => io.observe(c));
  }
  // spotlight on cards
  $$(".skill, .ba-teaser, .codecard, .metric").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", e.clientX - r.left + "px");
      el.style.setProperty("--my", e.clientY - r.top + "px");
    });
  });
  // language change: refresh texts owned by this file
  if (window.i18n) window.i18n.onChange(() => {
    renderGH();
    if (!running && stateEl) stateEl.textContent = t("idle");
    if (dlg && dlg.open) renderList();
  });
})();
