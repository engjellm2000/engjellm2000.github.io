import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { CV, useI18n } from "../i18n/I18n";
import { LANGS, type Lang } from "../i18n/strings";
import { Icon } from "./Icons";
import { isMac } from "../lib/env";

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
  const [dark, setDark] = useState(true);
  const [active, setActive] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(scrollY > 8);
      const hero = document.getElementById("top");
      setDark(!!hero && hero.getBoundingClientRect().bottom > 68);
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
    <header className={`site-header${scrolled ? " is-scrolled" : ""}${dark ? " on-dark" : ""}`} id="site-header">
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
