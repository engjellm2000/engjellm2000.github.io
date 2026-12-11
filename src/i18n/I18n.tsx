import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { LANGS, STRINGS, type Key, type Lang } from "./strings";

const STORAGE_KEY = "em-portfolio-lang";

export const CV: Record<Lang, string> = {
  de: "/cv/pdf/Engjell-Mustafa-Lebenslauf-DE.pdf",
  en: "/cv/pdf/Engjell-Mustafa-CV-EN.pdf",
  sq: "/cv/pdf/Engjell-Mustafa-CV-SQ.pdf",
};
export const CV_BA: Record<Lang, string> = {
  de: "/cv/pdf/Engjell-Mustafa-Business-Analyst-DE.pdf",
  en: "/cv/pdf/Engjell-Mustafa-Business-Analyst-EN.pdf",
  sq: "/cv/pdf/Engjell-Mustafa-Business-Analyst-SQ.pdf",
};

function detect(): Lang {
  const isLang = (v: unknown): v is Lang => LANGS.includes(v as Lang);
  const fromUrl = new URLSearchParams(location.search).get("lang");
  if (isLang(fromUrl)) return fromUrl;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isLang(saved)) return saved;
  } catch { /* storage unavailable */ }
  const browser = (navigator.language || "de").slice(0, 2).toLowerCase();
  return isLang(browser) ? browser : "de";
}

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: Key) => string };
const I18nContext = createContext<Ctx | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detect);
  const t = useCallback((k: Key) => STRINGS[lang][k] ?? STRINGS.de[k] ?? k, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { localStorage.setItem(STORAGE_KEY, l); } catch { /* ignore */ }
    const url = new URL(location.href);
    url.searchParams.set("lang", l);
    history.replaceState(null, "", url);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = STRINGS[lang]["meta.title"];
    document.querySelector('meta[name="description"]')?.setAttribute("content", STRINGS[lang]["meta.description"]);
  }, [lang]);

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): Ctx {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside <I18nProvider>");
  return ctx;
}

/** Splits the stored "<li>…</li><li>…</li>" highlight strings into plain items. */
export function listItems(html: string): string[] {
  return [...html.matchAll(/<li>(.*?)<\/li>/gs)].map((m) => m[1].replace(/&amp;/g, "&"));
}
