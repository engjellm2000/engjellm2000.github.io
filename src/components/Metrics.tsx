import { useEffect, useRef, useState } from "react";
import { animate, useInView } from "motion/react";
import { LT } from "../i18n/extra";
import { useI18n } from "../i18n/I18n";
import { fmtMB, fold, LANG_COL, loadGitHub, REPOS, useGitHub } from "../lib/github";
import { reducedMotion } from "../lib/env";

function CountUp({ to }: { to: number }) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const [v, setV] = useState(reducedMotion ? to : 0);
  useEffect(() => {
    if (!inView || reducedMotion) return;
    const c = animate(0, to, { duration: 0.9, ease: [0.2, 0.8, 0.2, 1], onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [inView, to]);
  return <b ref={ref}>{v}</b>;
}

export function Metrics() {
  const { t, lang } = useI18n();
  const { data, live } = useGitHub();
  useEffect(() => { loadGitHub(); }, []);
  const all: Record<string, number> = {};
  REPOS.forEach((r) => { for (const [k, v] of Object.entries(data[r].langs)) all[k] = (all[k] || 0) + v; });
  const { shares, total } = fold(all);
  const name = (k: string) => (k === "Other" ? LT[lang].other : k);

  return (
    <section className="metrics" aria-label={t("metrics.aria")} data-station="globe">
      <div className="container metrics-grid">
        <div className="metric"><CountUp to={4} /><span>{t("metrics.repos")}</span></div>
        <div className="metric"><CountUp to={20} /><span>{t("metrics.services")}</span></div>
        <div className="metric"><b>{fmtMB(total, lang)}</b><span>{t("metrics.code")}</span></div>
        <div className="metric"><b>{t("glance.grade.value")}</b><span>{t("metrics.grade")}</span></div>
        <div className="metric metric-langs">
          <div className="langbar" role="img" aria-label={t("metrics.langbar")}>
            {shares.map((s) => <i key={s.key} style={{ width: `${s.pct.toFixed(2)}%`, background: LANG_COL[s.key] }} title={`${name(s.key)} ${Math.round(s.pct)} %`} />)}
          </div>
          <div className="langlegend">
            {shares.map((s) => <span key={s.key}><i style={{ background: LANG_COL[s.key] }} />{name(s.key)} <b>{Math.round(s.pct)} %</b></span>)}
          </div>
          <span className="langnote"><i className={`live-dot${live ? " on" : ""}`} aria-hidden="true" /><span>{live ? LT[lang].live : LT[lang].stat}</span></span>
        </div>
      </div>
    </section>
  );
}
