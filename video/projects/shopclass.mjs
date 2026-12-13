// Pantreg (formerly ShopClass): a shopper's guest checkout, the real trace of
// that order replayed from Jaeger, the same trace in Jaeger, and the order in
// the staff console.
//
// Needs the ShopClass Compose stack (C:\dev\ShopClass: docker compose up): the
// storefront on :3000, Jaeger on :16686, IDENTITY_DEV_EXPOSE_TOKENS for the
// disposable staff account. Checkout uses made-up test data only.
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { SHOP, signInAdmin } from "./shopclass/auth.mjs";
import { checkoutTrace } from "./shopclass/trace.mjs";

const TRACE_PAGE = pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), "shopclass", "trace.html")).href;
const REPO = "github.com/engjellm2000/pantreg-go-kafka-event-driven-microservices-platform";
const STACK = ["Go", "Kafka", "PostgreSQL", "Redis", "Next.js", "OpenTelemetry", "Kubernetes"];

export const posterAt = { key: "trace2", after: 2 };

/** Page loads happen in a cut: the video jumps from the click to the loaded page. */
async function arrive(s, path, target) {
  await s.cut(async () => {
    const until = Date.now() + 30_000;
    while (!String(await s.evaluate("location.pathname").catch(() => "")).startsWith(path)) {
      if (Date.now() > until) throw new Error(`the page never reached ${path}`);
      await s.wait(100);
    }
    await s.ready(target);
    await s.evaluate("document.fonts ? document.fonts.ready.then(() => true) : true");
    await s.wait(350);
  });
}

export async function scenes(s) {
  s.caption("intro");
  await s.card({ kicker: "01 · 2026", title: "Pantreg", accent: "treg", stack: STACK, footer: REPO }, 4800);

  // The shopper: search, product, cart, guest checkout with cash on delivery.
  await s.go(`${SHOP}/`, { waitFor: "input[type=search]" });
  await s.cut(async () => {
    // The first hero slide features a test product; start on the second.
    await s.click('button[aria-label^="Banneri 2"]', { ms: 30, after: 1100 });
    await s.moveTo({ x: 860, y: 420 }, 30);
  });
  s.caption("search");
  await s.wait(400);
  await s.type("input[type=search]", "khamrah", { cps: 10 });
  await s.wait(300);
  await s.press("Enter");
  const result = 'main a[href="/products/lattafa-khamrah"]';
  await arrive(s, "/search", result);
  await s.click(result, { ms: 650, after: 150 });
  const addToCart = 'button[aria-label="Shto Khamrah në shportë"]';
  await arrive(s, "/products/lattafa-khamrah", addToCart);
  await s.wait(800);

  s.caption("cart");
  await s.click(addToCart, { after: 900 });
  await s.click("text:Shiko shportën", { after: 150 });
  await arrive(s, "/cart", "text:Vazhdo te pagesa");
  await s.wait(1300);

  s.caption("checkout");
  await s.click("text:Vazhdo te pagesa", { after: 150 });
  await arrive(s, "/checkout", "#checkout-name");
  await s.type("#checkout-name", "Arta Demo", { cps: 14 });
  await s.cut(async () => {
    await s.setValue("#checkout-email", "arta.demo@pantreg.test");
    await s.setValue("#checkout-phone", "+383 44 000 000");
    await s.setValue("#checkout-address", "Rruga Demo 12");
    await s.setValue("#checkout-city", "Prishtinë");
    await s.setValue("#checkout-postal", "10000");
  });
  // Gliding to the button scrolls it into view with cash on delivery beside it.
  await s.moveTo("text:Konfirmo porosinë", 900);
  await s.wait(600);
  const placedAt = Date.now();
  // The cut starts right after the click: while the order is placed, the
  // summary briefly reads 0,00 € (the cart empties before the confirmation).
  await s.click("text:Konfirmo porosinë", { ms: 150, after: 120 });
  await s.cut(async () => {
    await s.ready("text:Faleminderit për porosinë", 60_000);
    // The confirmation replaces the form in place, so the page is still scrolled
    // to the payment step; show the confirmation from its heading.
    await s.evaluate("window.scrollTo({ top: 0, behavior: 'instant' })");
    await s.moveTo({ x: 1000, y: 560 }, 30);
    await s.wait(350);
  });
  s.caption("placed");
  await s.wait(3500);

  // How it works: the real trace of that checkout.
  let trace;
  await s.cut(async () => { trace = await checkoutTrace(placedAt - 3000); });
  s.vars.services = trace.services.length;
  s.vars.ms = Math.round(trace.end);
  await s.go(`${TRACE_PAGE}?n=1#${encodeURIComponent(JSON.stringify(trace))}`, { settle: 300 });
  s.caption("trace");
  await s.slowmo(0.5, async (rate) => {
    await s.evaluate("window.__play()");
    await s.wait(6000 / rate);
    s.caption("trace2");
    await s.until("window.__done", 90_000);
  });

  await s.go(`http://localhost:16686/trace/${trace.traceID}`, { waitFor: "text:Trace Start", settle: 1200 });
  s.caption("jaeger");
  await s.wait(900);
  await s.scrollBy(260, 1300);
  await s.wait(1700);

  // The staff side: the queues, then the same order, already checked and packed.
  await s.cut(async () => { await signInAdmin(s.cdp); });
  await s.go(`${SHOP}/admin`, { waitFor: "text:Mirë se erdhe" });
  // The confirmation shows the checkout's reference; staff see order numbers.
  // The newest order is the one placed above (checked by its test email).
  const code = await s.cut(async () => String(await s.evaluate(`fetch("/api/admin/orders", { cache: "no-store" })
    .then((r) => r.json())
    .then((page) => { const o = (page.items || [])[0]; return o && o.contactEmail === "arta.demo@pantreg.test" ? "#" + o.id.slice(0, 8).toUpperCase() : ""; })`)));
  if (!code) throw new Error("the newest order is not the one placed in this recording");
  s.caption("staff");
  await s.wait(1200);
  await s.moveTo({ x: 620, y: 470 }, 1100);
  await s.wait(1100);
  // The list loads after the page; the search box already holds the number, so wait for the row's link.
  const row = 'main a[href^="/admin/orders/"]';
  await s.go(`${SHOP}/admin/orders?q=${encodeURIComponent(code)}`, { waitFor: row });
  await s.wait(600);
  await s.click(row, { ms: 700, after: 150 });
  await arrive(s, "/admin/orders/", `text:Porosia ${code}`);
  s.caption("order");
  await s.wait(2100);
  await s.scrollBy(300, 1100);
  await s.wait(2400);

  s.caption("end");
  await s.card({ title: "Pantreg", accent: "treg", repo: REPO, footer: "engjellm2000.github.io" }, 3900);
  s.caption(null);
}
