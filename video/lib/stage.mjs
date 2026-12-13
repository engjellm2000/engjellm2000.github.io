// The stage plays a scene the way a person would: a visible cursor glides to
// what it clicks, text is typed letter by letter, pages scroll smoothly, and
// page loads happen inside cuts so the video never shows a blank page.
import { pathToFileURL } from "node:url";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { sleep } from "./cdp.mjs";

const CARD = pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), "..", "cards", "card.html")).href;

// Runs in every page before its own scripts: draws the cursor, follows real
// mouse events, and offers the lookups and animations the stage needs.
const PAGE_HELPERS = String.raw`(() => {
  if (window.__stage) return;
  const css = '#__vc{position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;transform:translate(-80px,-80px);will-change:transform;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}' +
    '#__vc i{position:absolute;left:-14px;top:-14px;width:28px;height:28px;border-radius:50%;border:2.5px solid #4f6dff;opacity:0;transform:scale(.3)}' +
    '#__vc i.on{animation:__vcr .5s ease-out}@keyframes __vcr{0%{opacity:.95;transform:scale(.3)}100%{opacity:0;transform:scale(1.5)}}' +
    '.__vspot{position:fixed;z-index:2147483646;pointer-events:none;border:2.5px solid #4f6dff;border-radius:12px;box-shadow:0 0 0 6px rgba(79,109,255,.18),0 0 28px rgba(79,109,255,.45);opacity:0;transition:opacity .35s ease}' +
    '.__vspot.on{opacity:1}.__vspot b{position:absolute;left:-2px;top:-30px;font:600 13px/1 ui-monospace,Consolas,monospace;color:#fff;background:#4f6dff;padding:6px 8px;border-radius:6px;white-space:nowrap}';
  let cursor;
  const install = () => {
    if (document.getElementById('__vc')) return;
    document.documentElement.spellcheck = false;
    const style = document.createElement('style'); style.textContent = css; document.documentElement.appendChild(style);
    cursor = document.createElement('div'); cursor.id = '__vc';
    cursor.innerHTML = '<svg width="26" height="30" viewBox="0 0 26 30"><path d="M2 2 L2 23 L7.6 18 L11.6 27.4 L15.6 25.6 L11.8 16.6 L19.4 16.6 Z" fill="#fff" stroke="#0b0d12" stroke-width="1.7" stroke-linejoin="round"/></svg><i></i>';
    document.documentElement.appendChild(cursor);
  };
  addEventListener('mousemove', (e) => { install(); cursor.style.transform = 'translate(' + (e.clientX - 2) + 'px,' + (e.clientY - 2) + 'px)'; }, true);
  addEventListener('mousedown', () => { install(); const r = cursor.querySelector('i'); r.classList.remove('on'); void r.offsetWidth; r.classList.add('on'); }, true);
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', install); else install();

  const visible = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && s.opacity !== '0'; };
  const norm = (s) => (s || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const INTERACTIVE = 'a,button,[role=button],[role=tab],[role=option],[role=menuitem],[role=link],label,summary,input,select,textarea';
  const byText = (root, text) => {
    const want = norm(text); let best = null; let bestScore = Infinity;
    for (const el of root.querySelectorAll(INTERACTIVE + ',h1,h2,h3,h4,p,li,span,div,td,th,dt,dd,strong,small,em,b,img')) {
      const t = norm(el.innerText || el.value || el.getAttribute('aria-label') || el.getAttribute('alt'));
      if (!t || !t.includes(want) || !visible(el)) continue;
      const r = el.getBoundingClientRect();
      const score = (t === want ? 0 : 1e8) + (el.matches(INTERACTIVE) ? 0 : 1e7) + r.width * r.height;
      if (score < bestScore) { best = el; bestScore = score; }
    }
    return best;
  };
  // "css", "text:words", or "css >> text:words" (text inside the first visible match of css).
  const find = (target) => {
    const parts = target.split(' >> ');
    let root = document;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      const last = i === parts.length - 1;
      let el = null;
      if (p.startsWith('text:')) el = byText(root, p.slice(5));
      else el = [...root.querySelectorAll(p)].find(visible) || null;
      if (!el) return null;
      if (last) return el;
      root = el;
    }
    return null;
  };
  const scroller = () => document.scrollingElement || document.documentElement;
  const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  window.__stage = {
    rect(target) {
      const el = find(target); if (!el) return null;
      const r = el.getBoundingClientRect();
      // Inside a fixed layer (a chat panel, a floating button) scrolling the page cannot bring it into view.
      let fixed = false;
      for (let e = el; e && !fixed; e = e.parentElement) fixed = getComputedStyle(e).position === 'fixed';
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, left: r.left, top: r.top, width: r.width, height: r.height, pageTop: r.top + scroller().scrollTop, fixed };
    },
    scrollTo(y, ms) {
      const el = scroller(); const html = document.documentElement;
      const from = el.scrollTop; const to = Math.max(0, Math.min(el.scrollHeight - innerHeight, y));
      if (Math.abs(to - from) < 2) return Promise.resolve();
      const before = html.style.scrollBehavior; html.style.scrollBehavior = 'auto';
      return new Promise((done) => {
        const t0 = performance.now();
        const step = (t) => { const k = Math.min(1, (t - t0) / ms); el.scrollTop = from + (to - from) * ease(k); if (k < 1) requestAnimationFrame(step); else { html.style.scrollBehavior = before; done(); } };
        requestAnimationFrame(step);
      });
    },
    spot(target, label, pad) {
      const el = find(target); if (!el) return false;
      const r = el.getBoundingClientRect();
      const s = document.createElement('div'); s.className = '__vspot';
      Object.assign(s.style, { left: (r.left - pad) + 'px', top: (r.top - pad) + 'px', width: (r.width + 2 * pad) + 'px', height: (r.height + 2 * pad) + 'px' });
      if (label) { const b = document.createElement('b'); b.textContent = label; s.appendChild(b); }
      document.documentElement.appendChild(s); requestAnimationFrame(() => s.classList.add('on'));
      return true;
    },
    unspot() { for (const s of document.querySelectorAll('.__vspot')) { s.classList.remove('on'); setTimeout(() => s.remove(), 400); } },
    setValue(target, value) {
      const el = find(target); if (!el) return false;
      const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
      el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    },
  };
})();`;

const KEYS = {
  Enter: { key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" },
  Escape: { key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 },
  Tab: { key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 },
  ArrowDown: { key: "ArrowDown", code: "ArrowDown", windowsVirtualKeyCode: 40 },
  ArrowUp: { key: "ArrowUp", code: "ArrowUp", windowsVirtualKeyCode: 38 },
};

export async function createStage(cdp, marks) {
  let rec = null;
  let pos = { x: 1150, y: 720 };
  let loads = 0;
  // A script error on a page would otherwise just stall the scene: say it out loud.
  cdp.onEvent((m) => {
    if (m.method === "Runtime.exceptionThrown") console.error("page error:", m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text);
  });
  // A strict style-src (the BI Agent sends one) would drop the cursor and
  // spotlight styles; only this recording browser ignores the page's CSP.
  await cdp.send("Page.setBypassCSP", { enabled: true });
  await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: PAGE_HELPERS });
  await cdp.evaluate(PAGE_HELPERS);

  const mouse = (type, extra = {}) => cdp.send("Input.dispatchMouseEvent", { type, x: pos.x, y: pos.y, ...extra });
  const js = (fn, ...args) => cdp.evaluate(`window.__stage.${fn}(${args.map((a) => JSON.stringify(a)).join(",")})`);

  async function locate(target, timeout = 15_000) {
    const until = Date.now() + timeout;
    for (;;) {
      const r = await js("rect", target).catch(() => null);
      if (r) return r;
      if (Date.now() > until) throw new Error(`not found on the page: ${target}`);
      await sleep(150);
    }
  }

  const stage = {
    cdp,
    /** Values measured during the recording, filled into caption {placeholders}. */
    vars: {},
    attach(recording) { rec = recording; },
    now: () => (rec ? rec.now() : 0),
    caption(key) { marks.push({ t: rec.now(), key }); },
    wait: (ms) => sleep(ms),
    evaluate: (expression) => cdp.evaluate(expression),
    /** Waits until a target is on the page (polling, so it survives page loads). */
    ready: (target, timeout = 30_000) => locate(target, timeout),

    /** Waits for a page promise (an expression), failing after timeout instead of hanging. */
    async until(expression, timeout = 60_000) {
      const r = await cdp.evaluate(`Promise.race([Promise.resolve(${expression}), new Promise((r) => setTimeout(() => r("__timeout"), ${timeout}))])`);
      if (r === "__timeout") throw new Error(`timed out waiting for ${expression}`);
      return r;
    },

    /**
     * Plays fn in slow motion: the page's animation clock (CSS animations and
     * requestAnimationFrame timestamps alike) and video time both run at
     * `rate`. Only for scenes whose speed is ours to choose (cards, replays).
     */
    async slowmo(rate, fn) {
      await cdp.send("Animation.enable");
      await cdp.send("Animation.setPlaybackRate", { playbackRate: rate });
      rec?.setRate(rate);
      try { return await fn(rate); } finally {
        rec?.setRate(1);
        await cdp.send("Animation.setPlaybackRate", { playbackRate: 1 });
      }
    },

    async cut(fn) {
      rec?.pause();
      try { return await fn(); } finally { await rec?.resume(); }
    },

    /** Loads a page inside a cut; waits for `waitFor` (a target) and the fonts before the video resumes. */
    async go(url, { waitFor, settle = 500 } = {}) {
      await stage.cut(async () => {
        await cdp.go(url);
        if (waitFor) await locate(waitFor, 30_000);
        await cdp.evaluate("document.fonts ? document.fonts.ready.then(() => true) : true");
        await sleep(settle);
        await mouse("mouseMoved");
      });
    },

    async scrollTo(target, ms = 900) {
      let y = target;
      if (typeof target === "string") {
        const r = await locate(target);
        y = r.pageTop - 110;
      }
      await cdp.evaluate(`window.__stage.scrollTo(${Math.round(y)}, ${ms})`);
      await sleep(120);
    },

    async scrollBy(dy, ms = 900) {
      const y = await cdp.evaluate("(document.scrollingElement || document.documentElement).scrollTop");
      await cdp.evaluate(`window.__stage.scrollTo(${Math.round(y + dy)}, ${ms})`);
      await sleep(120);
    },

    /** Brings a target into view (if it is not, and is not in a fixed layer) and glides the cursor onto it. */
    async moveTo(target, ms = 650) {
      let r = typeof target === "string" ? await locate(target) : { x: target.x, y: target.y };
      if (typeof target === "string" && !r.fixed && (r.top < 70 || r.top + r.height > 760)) {
        await stage.scrollTo(r.pageTop - 300, 700);
        r = await locate(target);
      }
      const from = { ...pos };
      const to = { x: r.x, y: r.y };
      const dist = Math.hypot(to.x - from.x, to.y - from.y);
      const bend = Math.min(60, dist * 0.12);
      const nx = -(to.y - from.y) / (dist || 1);
      const ny = (to.x - from.x) / (dist || 1);
      // Paced by the clock, not by step count: each event's round trip would
      // otherwise stretch a 650 ms glide to a second or more.
      const t0 = Date.now();
      for (;;) {
        const k = Math.min(1, (Date.now() - t0) / Math.max(1, ms));
        const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        const arc = Math.sin(Math.PI * e) * bend;
        pos = k < 1 ? { x: from.x + (to.x - from.x) * e + nx * arc, y: from.y + (to.y - from.y) * e + ny * arc } : to;
        await mouse("mouseMoved");
        if (k >= 1) break;
        await sleep(10);
      }
    },

    async click(target, { ms = 650, after = 350 } = {}) {
      await stage.moveTo(target, ms);
      await sleep(140);
      await mouse("mousePressed", { button: "left", clickCount: 1 });
      await sleep(90);
      await mouse("mouseReleased", { button: "left", clickCount: 1 });
      await sleep(after);
    },

    /**
     * Clicks a target that opens another view and cuts from the press to that view, so the release
     * and the loading in between (a "loading" line, a half-built page) never reach the video.
     * `ready` waits for the new view; it runs inside the cut, so it must not cut itself.
     */
    async clickInto(target, ready, { ms = 650 } = {}) {
      await stage.moveTo(target, ms);
      await sleep(140);
      await mouse("mousePressed", { button: "left", clickCount: 1 });
      await sleep(90);
      await stage.cut(async () => {
        await mouse("mouseReleased", { button: "left", clickCount: 1 });
        await ready();
      });
    },

    async type(target, text, { cps = 13 } = {}) {
      await stage.click(target, { after: 200 });
      let due = Date.now();
      for (const ch of text) {
        await cdp.send("Input.insertText", { text: ch });
        due += (1000 / cps) * (0.6 + Math.random() * 0.8);
        await sleep(Math.max(0, due - Date.now()));
      }
      await sleep(250);
    },

    async press(key) {
      const k = KEYS[key];
      if (!k) throw new Error(`unknown key ${key}`);
      await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", ...k });
      await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", ...k, text: undefined });
      await sleep(250);
    },

    /** Sets a form control's value directly (native dropdowns do not render in a recording). */
    async setValue(target, value) {
      await locate(target);
      await js("setValue", target, value);
    },

    async spotlight(target, { label = "", ms = 1800, pad = 8 } = {}) {
      await locate(target);
      await js("spot", target, label, pad);
      await sleep(ms);
      await js("unspot");
      await sleep(300);
    },

    /** A full-screen title card (language-neutral: names, stack, repository). */
    async card(content, ms = 3500) {
      await stage.go(`${CARD}?n=${++loads}#${encodeURIComponent(JSON.stringify(content))}`, { settle: 150 });
      await stage.slowmo(0.5, async (rate) => {
        await cdp.evaluate("document.body.classList.add('play')");
        await sleep(ms / rate);
      });
    },
  };
  return stage;
}
