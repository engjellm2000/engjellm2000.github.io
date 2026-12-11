import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { CV, useI18n } from "../i18n/I18n";
import { LANGS, type Lang } from "../i18n/strings";
import { Icon } from "./Icons";
import { isMac, reducedMotion, setMotion } from "../lib/env";
import { MOTION } from "../i18n/extra";

const NAV = [
  { href: "#work", key: "nav.work" },
  { href: "#skills", key: "nav.skills" },
  { href: "#about", key: "nav.about" },
  { href: "#contact", key: "nav.contact" },
] as const;
const LANG_TITLE: Record<Lang, string> = { de: "Deutsch", en: "English", sq: "Shqip" };

export function Header({ onPalette }: { onPalette: () => void }) {
  const { t, lang, setLang } = useI18n();
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(scrollY > 8);
      let cur: string | null = null;
      for (const n of NAV) {
        const el = document.querySelector(n.href);
        if (el) { const r = el.getBoundingClientRect(); if (r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.45) cur = n.href; }
      }
      setActive(cur);
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== "Escape") return;
      if (e instanceof MouseEvent && (e.target as HTMLElement).closest(".nav, .menu-toggle")) return;
      setOpen(false);
    };
    addEventListener("keydown", close);
    addEventListener("click", close);
    return () => { removeEventListener("keydown", close); removeEventListener("click", close); };
  }, [open]);

  const kbd = isMac ? "⌘K" : lang === "de" ? "Strg K" : "Ctrl K";

  return (
    <header className={`site-header${scrolled ? " is-scrolled" : ""} on-dark`} id="site-header">
      <div className="container header-inner">
        <a className="brand" href="#top" aria-label={t("nav.home")}>
          <span className="brand-mark" aria-hidden="true">EM</span>
          <span className="brand-name">Engjëll Mustafa</span>
        </a>

        <nav className={`nav${open ? " is-open" : ""}`} id="site-nav" aria-label={t("nav.main")}>
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className={active === n.href ? "is-active" : ""} aria-current={active === n.href ? "true" : undefined} onClick={() => setOpen(false)}>
              {t(n.key)}
              {active === n.href && <motion.span className="nav-pill" layoutId="nav-pill" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            </a>
          ))}
        </nav>

        <div className="header-actions">
          <button className={`motion-btn${reducedMotion ? "" : " on"}`} type="button" aria-pressed={!reducedMotion} aria-label={MOTION[lang][reducedMotion ? "on" : "off"]} title={MOTION[lang][reducedMotion ? "on" : "off"]} onClick={() => setMotion(reducedMotion)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><circle cx="12" cy="12" r="2.6" fill="currentColor" /></svg>
          </button>
          <button className="cmd-btn" type="button" aria-label={t("cmd.open")} onClick={onPalette}>
            <Icon name="search" /><kbd>{kbd}</kbd>
          </button>
          <div className="lang-switch" role="group" aria-label={t("nav.language")}>
            {LANGS.map((l) => (
              <button key={l} type="button" lang={l} title={LANG_TITLE[l]} aria-pressed={lang === l} onClick={() => setLang(l)}>
                {l.toUpperCase()}
              </button>
            ))}
          </div>
          <a className="btn btn-dark btn-sm header-cv" href={CV[lang]} target="_blank" rel="noopener">
            <Icon name="download" />
            <span>{t("nav.cv")}</span>
          </a>
          <button className="menu-toggle" type="button" aria-controls="site-nav" aria-expanded={open} aria-label={t(open ? "nav.close" : "nav.menu")} onClick={() => setOpen((o) => !o)}>
            <Icon name="menu" />
          </button>
        </div>
      </div>
    </header>
  );
}
