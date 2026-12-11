/** Live GitHub data (language bytes, last push) with a static fallback and a one-hour session cache. */
import { create } from "zustand";

export const REPOS = ["pantreg-go-kafka-event-driven-microservices-platform", "mitte-marketplace", "data-analyst-agent", "ecommerce-app"] as const;
export type Repo = (typeof REPOS)[number];
type RepoData = { pushed: string; langs: Record<string, number> };

const FALLBACK: Record<Repo, RepoData> = {
  "pantreg-go-kafka-event-driven-microservices-platform": { pushed: "2026-12-05", langs: { Go: 1186139, TypeScript: 774262, CSS: 220412, JavaScript: 61251, PowerShell: 50153, Python: 21989, PLpgSQL: 11908, Dockerfile: 7881, Swift: 2363 } },
  "mitte-marketplace": { pushed: "2026-11-05", langs: { Go: 843337, JavaScript: 424080, CSS: 232858, HTML: 29322, PLpgSQL: 6146, Dockerfile: 1985, PowerShell: 1905, Makefile: 245 } },
  "data-analyst-agent": { pushed: "2026-11-17", langs: { Python: 133747, JavaScript: 39088, CSS: 24138, HTML: 13964, Dockerfile: 455, Makefile: 211 } },
  "ecommerce-app": { pushed: "2025-09-15", langs: { TypeScript: 1461658, EJS: 85930, SCSS: 8117, JavaScript: 6155, Shell: 3953, Dockerfile: 3948, Groovy: 1612, HTML: 340 } },
};

/** Validated categorical palette in a fixed order; everything else folds into "Other". */
export const LANG_ORDER = ["Go", "TypeScript", "JavaScript", "Python", "CSS"] as const;
export const LANG_COL: Record<string, string> = { Go: "#2a78d6", TypeScript: "#eb6834", JavaScript: "#1baf7a", Python: "#eda100", CSS: "#e87ba4", Other: "#a3a9b8" };

export function fold(langs: Record<string, number>) {
  const out: Record<string, number> = {};
  let other = 0;
  for (const [k, v] of Object.entries(langs)) {
    if ((LANG_ORDER as readonly string[]).includes(k)) out[k] = (out[k] || 0) + v; else other += v;
  }
  if (other) out.Other = other;
  const keys = [...LANG_ORDER, "Other"].filter((k) => out[k]);
  const total = keys.reduce((a, k) => a + out[k], 0);
  return { shares: keys.map((k) => ({ key: k, bytes: out[k], pct: (100 * out[k]) / total })), total };
}

type GH = { data: Record<Repo, RepoData>; live: boolean };
export const useGitHub = create<GH>(() => ({ data: FALLBACK, live: false }));

const CACHE = "gh-cache-v1";
let started = false;
export async function loadGitHub() {
  if (started) return;
  started = true;
  try {
    const cached = sessionStorage.getItem(CACHE);
    if (cached) {
      const c = JSON.parse(cached);
      if (Date.now() - c.at < 36e5) { useGitHub.setState({ data: c.data, live: true }); return; }
    }
  } catch { /* ignore */ }
  try {
    const ctl = new AbortController();
    setTimeout(() => ctl.abort(), 6000);
    const res = await fetch("https://api.github.com/users/engjellm2000/repos?per_page=100", { signal: ctl.signal });
    if (!res.ok) throw new Error(String(res.status));
    const list: { name: string; pushed_at: string }[] = await res.json();
    const next = structuredClone(FALLBACK);
    await Promise.all(REPOS.map(async (name) => {
      const meta = list.find((x) => x.name === name);
      if (meta) next[name].pushed = meta.pushed_at;
      const r = await fetch(`https://api.github.com/repos/engjellm2000/${name}/languages`, { signal: ctl.signal });
      const langs = r.ok ? await r.json() : null;
      if (langs && Object.keys(langs).length) next[name].langs = langs;
    }));
    useGitHub.setState({ data: next, live: true });
    try { sessionStorage.setItem(CACHE, JSON.stringify({ at: Date.now(), data: next })); } catch { /* ignore */ }
  } catch { /* keep fallback */ }
}

export const fmtMB = (b: number, lang: string) =>
  (b / 1e6).toLocaleString(lang === "en" ? "en-US" : "de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " MB";
