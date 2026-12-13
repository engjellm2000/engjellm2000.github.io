// MITTE: a shopper asks the shopping assistant, buys on invoice (the local
// sandbox), the order emails arrive through the outbox relay, and staff open
// the order in the OMS.
//
// Needs the MITTE local-staging stack (C:\dev\mitte-marketplace, Compose with
// .env.local-staging): storefront and OMS on :18080, Mailpit on :18025, and the
// demo catalogue seeded (cmd/seed-demo-catalog). No Gemini key is set, so the
// assistant runs its rule-based catalogue fallback, and the captions say so.
// The staff sign-in reads STAFF_CREDENTIALS from that env file (MITTE_ENV_FILE
// overrides the path). Checkout uses made-up test data only.
import { SHOP, signInStaff } from "./mitte/auth.mjs";

const MAIL = "http://localhost:18025";
const REPO = "github.com/engjellm2000/mitte-marketplace";
const STACK = ["Go", "PostgreSQL", "Kafka", "React", "Vite", "Stripe", "Gemini API"];
const NAME = "Lena Demo";
const EMAIL = "lena.demo@mitte.test";

export const posterAt = { key: "assistant", after: 7 };

/** Waits for a single-page view at `path` showing `target`; runs inside clickInto's cut. */
async function landed(s, path, target) {
  const until = Date.now() + 30_000;
  while (!String(await s.evaluate("location.pathname").catch(() => "")).startsWith(path)) {
    if (Date.now() > until) throw new Error(`the page never reached ${path}`);
    await s.wait(100);
  }
  await s.ready(target);
  await s.evaluate("document.fonts ? document.fonts.ready.then(() => true) : true");
  await s.wait(350);
}

/** Waits for Mailpit to hold an email with this subject to the test address, received after `since`. */
async function mailFor(subject, since, timeout = 60_000) {
  const until = Date.now() + timeout;
  for (;;) {
    const list = await fetch(`${MAIL}/api/v1/messages?limit=20`).then((r) => r.json());
    const hit = (list.messages || []).find((m) => m.Subject === subject && m.To?.some((t) => t.Address === EMAIL) && Date.parse(m.Created) >= since);
    if (hit) return hit;
    if (Date.now() > until) throw new Error(`no "${subject}" email reached Mailpit`);
    await new Promise((r) => setTimeout(r, 500));
  }
}

/** Not recorded: the cookie banner is answered (necessary cookies only) before the video starts. */
export async function prepare(s) {
  await s.go(`${SHOP}/`, { waitFor: "text:Nur notwendige speichern" });
  await s.click("text:Nur notwendige speichern", { ms: 30, after: 400 });
}

export async function scenes(s) {
  s.caption("intro");
  await s.card({ kicker: "02 · 2026", title: "MITTE", accent: "TT", stack: STACK, footer: REPO }, 4800);

  // The shopper asks the assistant instead of browsing.
  const launcher = 'button[aria-label="MITTE Hilfecenter öffnen"]';
  await s.go(`${SHOP}/`, { waitFor: launcher });
  s.caption("assistant");
  await s.wait(300);
  await s.click(launcher, { ms: 800, after: 350 });
  await s.click("text:Stelle hier deine Frage", { ms: 500, after: 250 });
  await s.type("#assistant-message", "Shampoo unter 15 €", { cps: 13 });
  // Sent in a cut: the answer and its product photos load, and the panel is shown from the
  // question on (by itself it jumps to the end of a new answer, photos still loading).
  await s.cut(async () => {
    await s.press("Enter");
    await s.ready(".assistant-transcript .assistant-product", 20_000);
    await s.until(`Promise.race([
      Promise.all([...document.querySelectorAll(".assistant-transcript img")].map((i) => i.complete || new Promise((r) => { i.addEventListener("load", r, { once: true }); i.addEventListener("error", r, { once: true }); }))),
      new Promise((r) => setTimeout(r, 4000)),
    ]).then(() => true)`, 10_000);
    await s.evaluate(`(() => {
      const t = document.querySelector(".assistant-transcript");
      const a = [...t.querySelectorAll(".assistant-message.user")].pop();
      t.style.scrollBehavior = "auto";
      t.scrollTop += a.getBoundingClientRect().top - t.getBoundingClientRect().top - 12;
      return true;
    })()`);
    await s.wait(300);
  });
  await s.wait(2600);

  s.caption("product");
  await s.clickInto(".assistant-product .assistant-product-actions button", () => landed(s, "/produkt/", ".product-actions .route-cta"), { ms: 700 });
  // Opening a product leaves the chat open over the page; close it.
  await s.click('.assistant-panel button[aria-label="Hilfecenter schließen"]', { ms: 600, after: 500 });
  await s.click(".product-actions .route-cta", { ms: 800, after: 700 });
  await s.clickInto("text:Zur Kasse", () => landed(s, "/warenkorb", ".checkout-summary"), { ms: 600 });

  s.caption("cart");
  await s.wait(700);
  await s.spotlight(".delivery-progress", { ms: 1700, pad: 8 });
  await s.spotlight(".checkout-summary-lines", { ms: 2400, pad: 8 });

  s.caption("checkout");
  await s.type('input[autocomplete="name"]', NAME, { cps: 14 });
  await s.cut(async () => {
    await s.setValue('input[autocomplete="email"]', EMAIL);
    await s.setValue('input[autocomplete="billing name"]', NAME);
    await s.setValue('input[autocomplete="billing address-line1"]', "Musterstraße 12");
    await s.setValue('input[autocomplete="billing postal-code"]', "10115");
    await s.setValue('input[autocomplete="billing address-level2"]', "Berlin");
    // The invoice sandbox; native dropdowns do not render in a recording.
    await s.setValue('select:has(option[value="mitte_invoice"])', "mitte_invoice");
  });
  await s.moveTo("text:Sicher zur Kasse", 900);
  await s.wait(900);
  const placedAt = Date.now();
  await s.clickInto("text:Sicher zur Kasse", () => landed(s, "/zahlung/rechnung", "text:Prüfung abschließen"), { ms: 150 });

  s.caption("invoice");
  const orderId = String(await s.evaluate(`[...document.querySelectorAll("span")].find((e) => e.textContent.trim() === "Bestellnummer")?.nextElementSibling?.textContent.trim() || ""`));
  if (!/^\d+$/.test(orderId)) throw new Error(`no order number on the invoice page (got "${orderId}")`);
  await s.wait(1200);
  // The approval replaces the page's content in place; show it from the top.
  await s.clickInto("text:Prüfung abschließen", async () => {
    await s.ready("text:Bestellung bestätigt", 30_000);
    await s.evaluate("window.scrollTo({ top: 0, behavior: 'instant' })");
    await s.wait(300);
  }, { ms: 700 });
  await s.wait(2000);

  // How it works: both emails went through the database outbox and the mail relay.
  let mail;
  await s.cut(async () => { mail = await mailFor("Auftragsbestätigung", placedAt - 30_000); });
  await s.go(`${MAIL}/`, { waitFor: `a[href="/view/${mail.ID}"]`, settle: 600 });
  // Park the cursor in the empty sidebar, not on an older message (the list grows with every take).
  await s.cut(() => s.moveTo({ x: 110, y: 430 }, 30));
  s.caption("relays");
  await s.wait(1500);
  // The message body renders in a frame: give it a moment inside the cut.
  await s.clickInto(`a[href="/view/${mail.ID}"]`, async () => { await landed(s, `/view/${mail.ID}`, "text:Auftragsbestätigung"); await s.wait(900); }, { ms: 800 });
  await s.wait(3000);

  // The staff side: the same order in the OMS, found by its number.
  await s.cut(() => signInStaff(s.cdp));
  const search = 'input[placeholder="Bestellnummer, Kund:in oder E-Mail suchen"]';
  await s.go(`${SHOP}/oms`, { waitFor: ".oms-recent-row" });
  s.caption("oms");
  await s.wait(600);
  await s.type(search, orderId, { cps: 12 });
  // The list filters as you type (debounced); wait for this order alone.
  await s.cut(() => s.until(`new Promise((done) => {
    const tick = () => { const rows = [...document.querySelectorAll(".oms-recent-row")]; if (rows.length === 1 && rows[0].textContent.includes(${JSON.stringify(orderId)})) done(true); else setTimeout(tick, 100); };
    tick();
  })`, 15_000));
  await s.wait(400);
  await s.clickInto(".oms-recent-row", () => landed(s, `/oms/orders/${orderId}`, "text:Bestell-E-Mails"), { ms: 800 });
  await s.wait(1000);
  // The OMS header stays on top: leave room under it for the section's label.
  const emails = await s.evaluate(`window.__stage.rect("text:Bestell-E-Mails").pageTop`);
  await s.scrollTo(emails - 170, 1200);
  await s.wait(2200);

  s.caption("end");
  await s.card({ title: "MITTE", accent: "TT", repo: REPO, footer: "engjellm2000.github.io · Open Beauty Facts (ODbL 1.0 · CC BY-SA 3.0)" }, 4000);
  s.caption(null);
}
