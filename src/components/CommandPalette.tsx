import { useEffect, useState } from "react";
import { Command } from "cmdk";
import { AnimatePresence, motion } from "motion/react";
import { CL } from "../i18n/extra";
import { CV, CV_BA, useI18n } from "../i18n/I18n";
import { Icon } from "./Icons";
import { run } from "../lab/engine";
import { scrollToHash } from "../effects/SmoothScroll";

type Item = { group: string; label: string; keywords: string; action: () => void };

export function CommandPalette({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) {
  const { t, lang, setLang } = useI18n();
  const c = CL[lang];
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen(!open); }
      if (e.key === "Escape" && open) setOpen(false);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  useEffect(() => {
    if (!toast) return;
    const tm = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(tm);
  }, [toast]);

  const go = (hash: string) => () => scrollToHash(hash);
  const openUrl = (url: string) => () => window.open(url, "_blank", "noopener");
  const items: Item[] = [
    { group: c.go, label: c.work, keywords: "projects work", action: go("#work") },
    { group: c.go, label: "ShopClass", keywords: "kafka go microservices", action: go("#shopclass") },
    { group: c.go, label: "MITTE", keywords: "stripe marketplace", action: go("#mitte") },
    { group: c.go, label: "BI Agent", keywords: "python duckdb analytics", action: go("#bi-agent") },
    { group: c.go, label: c.thesis, keywords: "thesis rabbitmq node", action: go("#thesis") },
    { group: c.go, label: c.case, keywords: "bpmn business analyst retouren returns", action: () => { location.href = "/projects/retouren/"; } },
    { group: c.go, label: c.skills, keywords: "skills", action: go("#skills") },
    { group: c.go, label: c.about, keywords: "about", action: go("#about") },
    { group: c.go, label: c.contact, keywords: "contact email", action: go("#contact") },
    { group: c.dl, label: c.cvde, keywords: "cv resume lebenslauf pdf", action: openUrl(CV.de) },
    { group: c.dl, label: c.cven, keywords: "cv resume pdf english", action: openUrl(CV.en) },
    { group: c.dl, label: c.cvsq, keywords: "cv resume pdf shqip", action: openUrl(CV.sq) },
    { group: c.dl, label: c.cvba, keywords: "cv business analyst pdf", action: openUrl(CV_BA[lang]) },
    { group: c.act, label: c.sim, keywords: "demo simulation order kafka 3d", action: () => { scrollToHash("#top"); setTimeout(() => run("order"), 500); } },
    {
      group: c.act, label: c.mail, keywords: "email mail copy",
      action: async () => {
        try { await navigator.clipboard.writeText("engjellm2000@gmail.com"); setToast(c.copied); }
        catch { location.href = "mailto:engjellm2000@gmail.com"; }
      },
    },
    { group: c.open, label: "GitHub", keywords: "github code repos", action: openUrl("https://github.com/engjellm2000") },
    { group: c.open, label: "LinkedIn", keywords: "linkedin", action: openUrl("https://www.linkedin.com/in/engjell-mustafa") },
    { group: c.lang, label: "Deutsch", keywords: "german language sprache", action: () => setLang("de") },
    { group: c.lang, label: "English", keywords: "english language", action: () => setLang("en") },
    { group: c.lang, label: "Shqip", keywords: "albanian language gjuha", action: () => setLang("sq") },
  ];
  const groups = [...new Set(items.map((i) => i.group))];

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div className="cmdk-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
            <motion.div initial={{ opacity: 0, y: -14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.98 }} transition={{ type: "spring", stiffness: 520, damping: 36 }}>
              <Command className="cmd-box" label={t("cmd.title")} loop>
                <div className="cmd-input">
                  <Icon name="search" />
                  <Command.Input autoFocus placeholder={t("cmd.placeholder")} />
                  <kbd>Esc</kbd>
                </div>
                <Command.List className="cmd-list">
                  <Command.Empty className="cmd-empty">{c.none}</Command.Empty>
                  {groups.map((g) => (
                    <Command.Group key={g} heading={g}>
                      {items.filter((i) => i.group === g).map((i) => (
                        <Command.Item key={g + i.label} value={`${i.label} ${i.keywords} ${g}`} onSelect={() => { setOpen(false); i.action(); }}>
                          {i.label}
                        </Command.Item>
                      ))}
                    </Command.Group>
                  ))}
                </Command.List>
                <p className="cmd-foot">{t("cmd.foot")}</p>
              </Command>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {toast && (
          <motion.div className="toast on" role="status" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}>
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
