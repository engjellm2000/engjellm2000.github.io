import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { useI18n } from "../i18n/I18n";
import { run, setLabLang, startAmbient, statusText, useLab, type Scenario } from "./engine";
import { onScreen } from "../lib/env";

const LabScene = lazy(() => import("./LabScene"));

class GLBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

const SCENARIOS: { kind: Scenario; key: string; label: "lab.order" | "lab.duplicate" | "lab.fraud" }[] = [
  { kind: "order", key: "1", label: "lab.order" },
  { kind: "duplicate", key: "2", label: "lab.duplicate" },
  { kind: "fraud", key: "3", label: "lab.fraud" },
];

export function Lab() {
  const { t, lang } = useI18n();
  const { status, active, log } = useLab();
  const stage = useRef<HTMLDivElement>(null);
  const logRef = useRef<HTMLOListElement>(null);
  const [vertical, setVertical] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => setLabLang(lang), [lang]);

  // layout mode + render only while on screen
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => setVertical(el.clientWidth < 520);
    const vis = () => setVisible(onScreen(el) && !document.hidden);
    measure(); vis();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    addEventListener("scroll", vis, { passive: true });
    document.addEventListener("visibilitychange", vis);
    return () => { ro.disconnect(); removeEventListener("scroll", vis); document.removeEventListener("visibilitychange", vis); };
  }, []);

  // autoplay once + ambient metrics + keyboard shortcuts
  useEffect(() => {
    let stopAmbient = () => {};
    const auto = setTimeout(() => { if (useLab.getState().status === "idle") run("order"); stopAmbient = startAmbient(); }, 1600);
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, select, [cmdk-root]") || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = ({ "1": "order", "2": "duplicate", "3": "fraud" } as Record<string, Scenario>)[e.key];
      if (k && onScreen(document.getElementById("top"))) run(k);
    };
    addEventListener("keydown", onKey);
    return () => { clearTimeout(auto); stopAmbient(); removeEventListener("keydown", onKey); };
  }, []);

  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [log]);

  const fallback = <p className="lab3d-fallback">ShopClass · gateway → checkout → orders → payments → invoicing · Kafka</p>;

  return (
    <div className="lab" id="lab">
      <div className="lab-head">
        <span className="lab-dots" aria-hidden="true"><i /><i /><i /></span>
        <p id="lab-title"><span>shopclass</span> · <span>{t("lab.title")}</span></p>
        <span className={`lab-state${status === "running" ? " busy" : ""}`}>{statusText(status)}</span>
      </div>
      <div className="lab-stage lab-stage-3d" ref={stage} role="img" aria-label={t("lab.aria")}>
        <GLBoundary fallback={fallback}>
          <Suspense fallback={<div className="lab3d-loading" aria-hidden="true" />}>
            <LabScene vertical={vertical} active={visible} host={stage} />
          </Suspense>
        </GLBoundary>
      </div>
      <div className="lab-controls" role="group" aria-label={t("lab.controls")}>
        {SCENARIOS.map((s) => (
          <button key={s.kind} type="button" className={`lab-btn${s.kind === "order" ? " lab-btn-primary" : ""}${active === s.kind ? " on" : ""}`} onClick={() => run(s.kind)} data-magnetic>
            <span className="lab-key">{s.key}</span><span>{t(s.label)}</span>
          </button>
        ))}
      </div>
      <ol className="lab-log" ref={logRef} aria-live="polite" aria-label={t("lab.log")}>
        {log.map((l) => (
          <li key={l.id} className={`lab-line lab-${l.kind}`}>
            <span className="lab-time">{l.time}</span><span className="lab-svc">{l.svc}</span><span className="lab-msg">{l.msg}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
