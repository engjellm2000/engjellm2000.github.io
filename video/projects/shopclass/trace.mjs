// Fetches the real Jaeger trace of the checkout the video just placed and
// reduces it to what the replay draws: synchronous calls between services and
// the Kafka events each service published and consumed, in trace time.
import { sleep } from "../../lib/cdp.mjs";

const JAEGER = "http://localhost:16686";

/** The newest trace with a POST /v1/checkouts span that started after sinceMs, once its span count stops growing. */
export async function checkoutTrace(sinceMs, { timeoutMs = 60_000 } = {}) {
  const until = Date.now() + timeoutMs;
  let id = null, last = -1, stable = 0;
  while (Date.now() < until) {
    const q = new URLSearchParams({ service: "checkout", operation: "POST /v1/checkouts", start: String(sinceMs * 1000), end: String(Date.now() * 1000 + 6e7), limit: "5" });
    const found = (await (await fetch(`${JAEGER}/api/traces?${q}`)).json()).data ?? [];
    const newest = found.sort((a, b) => Math.min(...b.spans.map((s) => s.startTime)) - Math.min(...a.spans.map((s) => s.startTime)))[0];
    if (newest) {
      id = newest.traceID;
      const n = newest.spans.length;
      if (n === last && ++stable >= 3) break;
      if (n !== last) { last = n; stable = 0; }
    }
    await sleep(1500);
  }
  if (!id) throw new Error("no checkout trace found in Jaeger");
  const trace = (await (await fetch(`${JAEGER}/api/traces/${id}`)).json()).data[0];
  return traceModel(trace);
}

export function traceModel(trace) {
  const service = Object.fromEntries(Object.entries(trace.processes).map(([k, v]) => [k, v.serviceName]));
  const byId = new Map(trace.spans.map((s) => [s.spanID, s]));
  const t0 = Math.min(...trace.spans.map((s) => s.startTime));
  const ms = (us) => Math.round(((us - t0) / 1000) * 10) / 10;
  const parentOf = (s) => byId.get(s.references?.find((r) => r.refType === "CHILD_OF")?.spanID ?? s.references?.[0]?.spanID);
  const calls = [];
  const events = new Map();
  const writes = [];
  for (const s of [...trace.spans].sort((a, b) => a.startTime - b.startTime)) {
    const op = s.operationName;
    const svc = service[s.processID];
    const parent = parentOf(s);
    if (op.startsWith("consume ")) {
      const type = op.slice(8);
      const producer = parent ? service[parent.processID] : svc;
      const key = `${type}|${parent?.spanID ?? s.spanID}`;
      if (!events.has(key)) events.set(key, { type, producer, consumers: [] });
      const e = events.get(key);
      if (!e.consumers.some((c) => c.service === svc)) e.consumers.push({ service: svc, t: ms(s.startTime), d: Math.round(s.duration / 100) / 10 });
    } else if (/^db (INSERT|UPDATE|DELETE)/.test(op)) {
      writes.push({ service: svc, t: ms(s.startTime) });
    } else if (!op.startsWith("db ") && !op.startsWith("call ")) {
      const from = parent ? service[parent.processID] : "client";
      if (from !== svc) calls.push({ from, to: svc, op: op.replace(/^shopclass\.[a-z]+\.v1\./, ""), t: ms(s.startTime), d: Math.round(s.duration / 100) / 10 });
    }
  }
  const list = [...events.values()].map((e) => ({ ...e, t: Math.min(...e.consumers.map((c) => c.t)) })).sort((a, b) => a.t - b.t);
  const end = Math.max(...trace.spans.map((s) => ms(s.startTime + s.duration)));
  return {
    traceID: trace.traceID,
    spans: trace.spans.length,
    services: [...new Set(Object.values(service))].filter((s) => s !== "jaeger"),
    end,
    calls,
    events: list,
    writes,
  };
}
