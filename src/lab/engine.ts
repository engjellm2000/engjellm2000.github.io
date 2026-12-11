/**
 * Scenario engine of the ShopClass lab.
 * Time-based and renderer-agnostic: every hop resolves after its duration, the 3D scene only
 * visualises the packets that are in flight. The event log is reactive (zustand).
 */
import { create } from "zustand";
import { L } from "../i18n/extra";
import type { Lang } from "../i18n/strings";
import { reducedMotion, sleep } from "../lib/env";

export const NODE_IDS = [
  "gateway", "checkout", "orders", "payments", "invoicing",
  "inventory", "fraud", "fulfilment", "notifications", "analytics",
] as const;
export type NodeId = (typeof NODE_IDS)[number];
export type Scenario = "order" | "duplicate" | "fraud";
type LogKind = "ev" | "http" | "ok" | "warn";

export const COLORS = { ev: "#8ea2ff", ok: "#4fd1a1", warn: "#fbbf24", http: "#e6e9f2", ambient: "#5b6478" };

export type Packet = { id: number; from: NodeId; to: NodeId; label: string; color: string; start: number; dur: number; direct: boolean };
export type LogLine = { id: number; time: string; svc: string; msg: string; kind: LogKind };

/** Mutable, non-reactive state read by the renderer every frame. */
export const live = {
  packets: [] as Packet[],
  flashes: {} as Partial<Record<NodeId, { cls: "send" | "hot" | "held" | "dup"; until: number }>>,
};

type LabState = {
  status: "idle" | "running" | "done";
  active: Scenario | null;
  log: LogLine[];
};
export const useLab = create<LabState>(() => ({ status: "idle", active: null, log: [] }));

let lang: Lang = "de";
export const setLabLang = (l: Lang) => { lang = l; };
const t = (k: keyof (typeof L)["de"]) => L[lang][k];

const travelListeners = new Set<(color: string) => void>();
export const onTravel = (fn: (color: string) => void) => { travelListeners.add(fn); return () => { travelListeners.delete(fn); }; };

let seq = 0, runId = 0, t0 = 0;

function flash(id: NodeId, cls: "send" | "hot" | "held" | "dup" = "hot", ms = 900) {
  live.flashes[id] = { cls, until: performance.now() + ms };
}

function travel(from: NodeId, to: NodeId, label: string, color: string, dur = 900, direct = false): Promise<void> {
  flash(from, "send", 700);
  if (!direct) travelListeners.forEach((fn) => fn(color));
  if (reducedMotion) { flash(to); return sleep(650); }
  const p: Packet = { id: ++seq, from, to, label, color, start: performance.now(), dur, direct };
  live.packets.push(p);
  return new Promise((resolve) => setTimeout(() => {
    live.packets = live.packets.filter((x) => x !== p);
    flash(to);
    resolve();
  }, dur));
}

function log(svc: string, msg: string, kind: LogKind = "ev") {
  const ms = Math.max(0, performance.now() - t0);
  const line: LogLine = { id: ++seq, time: (ms / 1000).toFixed(3).padStart(6, "0") + "s", svc, msg, kind };
  useLab.setState((s) => ({ log: [...s.log, line].slice(-40) }));
}

async function orderUntilPayment(id: number): Promise<boolean> {
  log("client", t("req"), "http");
  await travel("gateway", "checkout", "HTTP", COLORS.http, 700, true); if (id !== runId) return false;
  log("gateway", t("http"), "http");
  log("checkout", "→ CheckoutStarted");
  await travel("checkout", "orders", "CheckoutStarted", COLORS.ev); if (id !== runId) return false;
  log("orders", "→ OrderPlaced  (inventory, fraud)");
  await Promise.all([travel("orders", "inventory", "OrderPlaced", COLORS.ev), travel("orders", "fraud", "OrderPlaced", COLORS.ev, 1000)]); if (id !== runId) return false;
  log("inventory", "→ StockReserved");
  log("fraud", "→ FraudAllowed");
  await Promise.all([travel("inventory", "orders", "StockReserved", COLORS.ev), travel("fraud", "orders", "FraudAllowed", COLORS.ev, 1000)]); if (id !== runId) return false;
  log("orders", "→ PaymentRequested");
  await travel("orders", "payments", "PaymentRequested", COLORS.ev); if (id !== runId) return false;
  log("payments", t("webhook"), "http");
  return true;
}

async function afterPayment(id: number): Promise<boolean> {
  log("payments", "→ PaymentCaptured  (orders, inventory)");
  await Promise.all([travel("payments", "orders", "PaymentCaptured", COLORS.ev), travel("payments", "inventory", "PaymentCaptured", COLORS.ev, 1000)]); if (id !== runId) return false;
  log("inventory", "→ StockConfirmed");
  await travel("inventory", "orders", "StockConfirmed", COLORS.ev); if (id !== runId) return false;
  log("orders", "→ OrderPaid  (invoicing, fulfilment, analytics)", "ok");
  await Promise.all([travel("orders", "invoicing", "OrderPaid", COLORS.ok), travel("orders", "fulfilment", "OrderPaid", COLORS.ok, 1000), travel("orders", "analytics", "OrderPaid", COLORS.ok, 1100)]); if (id !== runId) return false;
  log("invoicing", "→ InvoiceIssued");
  await travel("invoicing", "notifications", "InvoiceIssued", COLORS.ok); if (id !== runId) return false;
  log("notifications", t("mail"), "ok");
  log("orders", t("paid"), "ok");
  return true;
}

export async function run(kind: Scenario) {
  const id = ++runId;
  live.packets = [];
  t0 = performance.now();
  useLab.setState({ status: "running", active: kind, log: [] });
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
    if (!(await orderUntilPayment(id))) return;
    if (!(await afterPayment(id))) return;
    if (kind === "duplicate") {
      await sleep(500);
      log("payments", t("dup"), "warn");
      flash("payments", "dup", 1800);
      await sleep(900); if (id !== runId) return;
      log("payments", t("dupok"), "ok");
    }
  }
  if (id === runId) useLab.setState({ status: "done" });
}

/** Background "metrics" events towards analytics while nothing else runs. */
export function startAmbient(): () => void {
  if (reducedMotion) return () => {};
  const timer = setInterval(() => {
    if (useLab.getState().status === "running" || document.hidden) return;
    const from = NODE_IDS[Math.floor(Math.random() * 9)];
    travel(from, "analytics", "metrics", COLORS.ambient, 1400);
  }, 2600);
  return () => clearInterval(timer);
}

export const statusText = (s: LabState["status"]) => t(s === "idle" ? "idle" : s === "running" ? "running" : "done");
