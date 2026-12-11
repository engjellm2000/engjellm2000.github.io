import { useRef } from "react";
import { motion } from "motion/react";
import { CV, useI18n } from "../i18n/I18n";
import type { Key, Lang } from "../i18n/strings";
import { Icon, type IconName } from "./Icons";
import { SKILLS } from "../data/projects";
import { EventField } from "../effects/EventField";
import { reducedMotion } from "../lib/env";

const CHIP_I18N: Record<string, Record<Lang, string>> = {
  Idempotenz: { de: "Idempotenz", en: "Idempotency", sq: "Idempotencë" },
};

/** Spotlight follows the pointer inside a card (CSS reads --mx/--my). */
const spot = (e: React.PointerEvent<HTMLElement>) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
};

export function Skills() {
  const { t, lang } = useI18n();
  return (
    <section className="section section-tinted" id="skills" aria-labelledby="skills-title">
      <div className="container">
        <header className="section-head">
          <p className="kicker">{t("skills.kicker")}</p>
          <h2 id="skills-title">{t("skills.title")}</h2>
          <p className="section-lead">{t("skills.lead")}</p>
        </header>
        <div className="skill-grid">
          {SKILLS.map((s, i) => (
            <motion.article
              key={s.title}
              className="skill"
              onPointerMove={spot}
              initial={reducedMotion ? false : { opacity: 0, y: 24, rotateX: -12 }}
              whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
              viewport={{ once: true, margin: "0px 0px -8% 0px" }}
              transition={{ duration: 0.6, delay: (i % 3) * 0.08, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <Icon name={s.icon as IconName} className="skill-icon" />
              <h3>{t(s.title as Key)}</h3>
              <p>{t(s.text as Key)}</p>
              <ul className="chips chips-muted">{s.chips.map((c) => <li key={c}>{CHIP_I18N[c]?.[lang] ?? c}</li>)}</ul>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function About() {
  const { t } = useI18n();
  const principles = [1, 2, 3, 4] as const;
  return (
    <section className="section" id="about" aria-labelledby="about-title">
      <div className="container about-grid">
        <div className="about-main">
          <p className="kicker">{t("about.kicker")}</p>
          <h2 id="about-title">{t("about.title")}</h2>
          <p>{t("about.p1")}</p>
          <p>{t("about.p2")}</p>
        </div>
        <aside className="about-side">
          <div className="card">
            <p className="card-label">{t("about.edu")}</p>
            <p className="card-title">{t("about.edu.title")}</p>
            <p className="card-text">{t("about.edu.school")}</p>
            <p className="card-meta">{t("about.edu.meta")}</p>
            <p className="card-text card-sep">{t("about.edu.thesis")}</p>
          </div>
          <div className="card">
            <p className="card-label">{t("about.langs")}</p>
            <ul className="lang-list">
              <li><span>{t("about.lang.sq")}</span><span>{t("about.lang.native")}</span></li>
              <li><span>{t("about.lang.de")}</span><span>{t("about.lang.de.level")}</span></li>
              <li><span>{t("about.lang.en")}</span><span>{t("about.lang.fluent")}</span></li>
            </ul>
          </div>
        </aside>
      </div>
      <div className="container">
        <div className="principles">
          {principles.map((n) => (
            <div className="principle" key={n}>
              <span className="principle-num">0{n}</span>
              <h3>{t(`pr${n}.title` as Key)}</h3>
              <p>{t(`pr${n}.text` as Key)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Contact() {
  const { t } = useI18n();
  const mailBtn = useRef<HTMLAnchorElement>(null);
  return (
    <section className="contact" id="contact" aria-labelledby="contact-title">
      <EventField mode="sink" density={1100} max={700} target={mailBtn} />
      <div className="container contact-grid">
        <div>
          <p className="kicker kicker-light">{t("contact.kicker")}</p>
          <h2 id="contact-title">{t("contact.title")}</h2>
          <p className="contact-lead">{t("contact.lead")}</p>
          <a className="btn btn-light btn-lg" href="mailto:engjellm2000@gmail.com" ref={mailBtn}>
            <Icon name="mail" />engjellm2000@gmail.com
          </a>
        </div>
        <div className="contact-side">
          <div className="contact-block">
            <p className="contact-label">{t("contact.cv")}</p>
            <ul className="cv-list">
              <li><a href={CV.de} target="_blank" rel="noopener" lang="de"><Icon name="download" />Deutsch</a></li>
              <li><a href={CV.en} target="_blank" rel="noopener" lang="en"><Icon name="download" />English</a></li>
              <li><a href={CV.sq} target="_blank" rel="noopener" lang="sq"><Icon name="download" />Shqip</a></li>
            </ul>
          </div>
          <div className="contact-block">
            <p className="contact-label">{t("contact.profiles")}</p>
            <ul className="cv-list">
              <li><a href="https://github.com/engjellm2000" target="_blank" rel="noreferrer"><Icon name="github" />github.com/engjellm2000</a></li>
              <li><a href="https://www.linkedin.com/in/engjell-mustafa" target="_blank" rel="noreferrer"><Icon name="linkedin" />linkedin.com/in/engjell-mustafa</a></li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <p>© 2026 Engjëll Mustafa · <span>{t("footer.location")}</span></p>
        <p><span>{t("footer.built")}</span> <a href="https://github.com/engjellm2000/engjellm2000.github.io" target="_blank" rel="noreferrer">{t("footer.source")}</a></p>
      </div>
    </footer>
  );
}
