import { useEffect, useRef } from "react";
import { CV, useI18n } from "../i18n/I18n";
import { Icon } from "./Icons";
import { Lab } from "../lab/Lab";
import { onTravel } from "../lab/engine";
import { EventField, type FieldHandle } from "../effects/EventField";
import { KineticHeadline } from "../effects/KineticHeadline";

export function Hero({ ready }: { ready: boolean }) {
  const { t, lang } = useI18n();
  const field = useRef<FieldHandle>(null);
  useEffect(() => onTravel((c) => field.current?.broadcast(c)), []);

  return (
    <section className="hero-lab" id="top" aria-labelledby="hero-title">
      <EventField ref={field} lanes={11} density={520} max={1700} clickable />
      <div className="container lab-grid">
        <div className="lab-copy">
          <p className="status status-dark"><span className="status-dot" aria-hidden="true" /><span>{t("hero.status")}</span></p>
          <KineticHeadline id="hero-title" text={t("hero.title")} start={ready} />
          <p className="lead">{t("hero.lead")}</p>
          <div className="hero-actions">
            <a className="btn btn-primary" href="#work"><span>{t("hero.cta.work")}</span><Icon name="arrow" /></a>
            <a className="btn btn-ghost" href={CV[lang]} target="_blank" rel="noopener"><Icon name="download" /><span>{t("hero.cta.cv")}</span></a>
          </div>
          <ul className="social social-dark">
            <li><a href="https://github.com/engjellm2000" target="_blank" rel="noreferrer"><Icon name="github" />GitHub</a></li>
            <li><a href="https://www.linkedin.com/in/engjell-mustafa" target="_blank" rel="noreferrer"><Icon name="linkedin" />LinkedIn</a></li>
            <li><a href="mailto:engjellm2000@gmail.com"><Icon name="mail" />engjellm2000@gmail.com</a></li>
          </ul>
          <p className="lab-hint">{t("lab.hint")}</p>
        </div>
        <Lab />
      </div>
    </section>
  );
}
