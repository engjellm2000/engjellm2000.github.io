import { useId, useMemo, useState, type JSX } from "react";
import { motion } from "motion/react";
import hljs from "highlight.js/lib/core";
import go from "highlight.js/lib/languages/go";
import python from "highlight.js/lib/languages/python";
import typescript from "highlight.js/lib/languages/typescript";
import { LT } from "../i18n/extra";
import { listItems, useI18n } from "../i18n/I18n";
import type { Key } from "../i18n/strings";
import { Icon } from "./Icons";
import { BiAgentDiagram, MitteDiagram, ShopClassDiagram, ThesisDiagram } from "./Diagrams";
import { PROJECTS, type Project } from "../data/projects";
import { VIDEOS } from "../data/videos";
import { ProjectVideo } from "./ProjectVideo";
import { EXCERPTS, type Excerpt } from "../data/code";
import { fmtMB, fold, LANG_COL, useGitHub, type Repo } from "../lib/github";
import { reducedMotion } from "../lib/env";

hljs.registerLanguage("go", go);
hljs.registerLanguage("python", python);
hljs.registerLanguage("typescript", typescript);

const DIAGRAMS: Record<Project["diagram"], (p: { id: string }) => JSX.Element> = {
  ShopClass: ShopClassDiagram, Mitte: MitteDiagram, BiAgent: BiAgentDiagram, Thesis: ThesisDiagram,
};

const reveal = reducedMotion
  ? {}
  : { initial: { opacity: 0, y: 28 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "0px 0px -10% 0px" }, transition: { duration: 0.7, ease: [0.2, 0.8, 0.2, 1] as const } };

function RepoLive({ repo }: { repo: Repo }) {
  const { lang } = useI18n();
  const d = useGitHub((s) => s.data[repo]);
  const { shares, total } = fold(d.langs);
  const days = Math.max(0, Math.floor((Date.now() - new Date(d.pushed + (d.pushed.length === 10 ? "T12:00:00" : "")).getTime()) / 864e5));
  const top = [...shares].sort((a, b) => b.bytes - a.bytes).slice(0, 3);
  const name = (k: string) => (k === "Other" ? LT[lang].other : k);
  return (
    <div className="repo-live">
      <div className="minibar">{shares.map((s) => <i key={s.key} style={{ width: `${s.pct.toFixed(2)}%`, background: LANG_COL[s.key] }} />)}</div>
      <p className="repo-meta">{top.map((s) => <span key={s.key}><i style={{ background: LANG_COL[s.key] }} />{name(s.key)} {Math.round(s.pct)} %</span>)}</p>
      <p className="repo-meta muted">{LT[lang].ago(days)} · {fmtMB(total, lang)} {LT[lang].size}</p>
    </div>
  );
}

function CodeCard({ ex, note }: { ex: Excerpt; note: Key }) {
  const { t } = useI18n();
  const html = useMemo(() => hljs.highlight(ex.code, { language: ex.lang }).value, [ex]);
  return (
    <>
      <div className="codecard">
        <div className="codehead"><span className="codefile">{ex.file}</span><span className="codelines">{t("code.lines")} {ex.lines}</span></div>
        <pre><code className={`hljs language-${ex.lang}`} dangerouslySetInnerHTML={{ __html: html }} /></pre>
      </div>
      <p className="code-note">{t(note)}</p>
      <a className="link-arrow" href={ex.url} target="_blank" rel="noreferrer"><Icon name="github" /><span>{t("code.open")}</span><Icon name="external" /></a>
    </>
  );
}

function ProjectCard({ p }: { p: Project }) {
  const { t } = useI18n();
  const [tab, setTab] = useState<"arch" | "code">("arch");
  const uid = useId();
  const Diagram = DIAGRAMS[p.diagram];
  const title = p.title.includes(".") ? t(p.title as Key) : p.title;
  const tabs = [
    { id: "arch" as const, label: t("tabs.arch"), icon: null },
    { id: "code" as const, label: t("tabs.code"), icon: <Icon name="code" /> },
  ];
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = tab === "arch" ? "code" : "arch";
    setTab(next);
    document.getElementById(`${p.id}-tab-${next}`)?.focus();
  };
  const video = VIDEOS[p.id];
  return (
    <motion.article className="project" id={p.id} aria-labelledby={`${p.id}-title`} data-station={p.id} {...reveal}>
      {video && <ProjectVideo id={p.id} title={title} duration={video.duration} />}
      <div className="project-meta">
        <p className="project-index">{p.num} <span>{t(p.kind)}</span> · {p.year}</p>
        <h3 id={`${p.id}-title`}>{title}</h3>
        <p className="project-tagline">{t(p.tagline)}</p>
        <ul className="chips chips-muted">{p.chips.map((c) => <li key={c}>{c}</li>)}</ul>
        <RepoLive repo={p.repo} />
        <a className="link-arrow" href={`https://github.com/engjellm2000/${p.repo}`} target="_blank" rel="noreferrer">
          <Icon name="github" /><span>{t("p.source")}</span><Icon name="external" />
        </a>
      </div>

      <div className="project-body">
        <div className="ptabs" role="tablist" aria-label={t("tabs.aria")} onKeyDown={onKey}>
          {tabs.map((x) => (
            <button key={x.id} className="ptab" role="tab" type="button" id={`${p.id}-tab-${x.id}`} aria-selected={tab === x.id} aria-controls={`${p.id}-${x.id}`} tabIndex={tab === x.id ? 0 : -1} onClick={() => setTab(x.id)}>
              {tab === x.id && <motion.span className="ptab-pill" layoutId={`${uid}-pill`} transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
              <span className="ptab-label">{x.icon}{x.label}</span>
            </button>
          ))}
        </div>
          <motion.div
            key={tab}
            className="ppanel"
            role="tabpanel"
            id={`${p.id}-${tab}`}
            aria-labelledby={`${p.id}-tab-${tab}`}
            initial={reducedMotion ? false : { opacity: 0, y: 10, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
          >
            {tab === "arch" ? (
              <>
                <figure className="diagram">
                  <Diagram id={`${p.id}-d`} />
                  <figcaption>{t("p.diagram")}</figcaption>
                </figure>
                <div className="details">
                  <div><h4>{t("p.challenge")}</h4><p>{t(p.challenge)}</p></div>
                  <div><h4>{t("p.solution")}</h4><p>{t(p.solution)}</p></div>
                  <div className="details-wide">
                    <h4>{t("p.highlights")}</h4>
                    <ul className="checks">{listItems(t(p.highlights)).map((h) => <li key={h}>{h}</li>)}</ul>
                  </div>
                </div>
              </>
            ) : (
              <CodeCard ex={EXCERPTS[p.excerpt]} note={p.note} />
            )}
          </motion.div>
      </div>
    </motion.article>
  );
}

export function Projects() {
  const { t } = useI18n();
  return (
    <section className="section" id="work" aria-labelledby="work-title">
      <div className="container">
        <header className="section-head">
          <p className="kicker">{t("work.kicker")}</p>
          <h2 id="work-title">{t("work.title")}</h2>
          <p className="section-lead">{t("work.lead")}</p>
        </header>
        {PROJECTS.map((p) => <ProjectCard key={p.id} p={p} />)}
        <motion.article className="ba-teaser" id="business-analyse" aria-labelledby="ba-title" data-station="bpmn" {...reveal}>
          <div className="ba-copy">
            <p className="project-index">05 <span>{t("ba.kicker")}</span></p>
            <h3 id="ba-title">{t("ba.title")}</h3>
            <p className="project-tagline">{t("ba.text")}</p>
            <ul className="chips chips-muted">{["BPMN 2.0", "SQL", "Requirements Engineering", "User Stories", "KPI-Dashboard"].map((c) => <li key={c}>{c}</li>)}</ul>
            <a className="btn btn-primary" href="/projects/retouren/"><span>{t("ba.cta")}</span><Icon name="arrow" /></a>
          </div>
          <a className="ba-preview" href="/projects/retouren/" tabIndex={-1} aria-hidden="true">
            <img src="/projects/retouren/bpmn/soll.svg" alt="" loading="lazy" width={2052} height={652} />
          </a>
        </motion.article>
      </div>
    </section>
  );
}
