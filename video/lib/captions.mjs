// Captions are written in three languages once per project; the recording
// only marks when each one starts.

export const LANGS = ["de", "en", "sq"];

/** One cue per mark: from its mark to the next one (or the end); a null key only ends the previous cue. */
export function buildCues(marks, texts, end, lang) {
  const sorted = [...marks].sort((a, b) => a.t - b.t);
  const cues = [];
  sorted.forEach((m, i) => {
    if (m.key === null) return;
    const text = texts[m.key]?.[lang];
    if (!text) throw new Error(`caption "${m.key}" has no ${lang} text`);
    const stop = i + 1 < sorted.length ? sorted[i + 1].t : end;
    if (stop > m.t) cues.push({ start: m.t, end: stop, text });
  });
  return cues;
}

const stamp = (s) => {
  const ms = Math.round(s * 1000);
  const p = (n, w = 2) => String(n).padStart(w, "0");
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)}.${p(ms % 1000, 3)}`;
};
const escape = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function toVtt(cues) {
  return "WEBVTT\n" + cues.map((c, i) => `\n${i + 1}\n${stamp(c.start)} --> ${stamp(c.end)}\n${escape(c.text)}\n`).join("");
}

/** Fills {name} placeholders with values measured during the recording, in every language. */
export function fillVars(texts, vars) {
  const fill = (text) => text.replace(/\{(\w+)\}/g, (m, name) => {
    if (vars[name] === undefined) throw new Error(`caption placeholder ${m} has no measured value`);
    return String(vars[name]);
  });
  return Object.fromEntries(Object.entries(texts).map(([key, langs]) => [key, Object.fromEntries(Object.entries(langs).map(([l, t]) => [l, fill(t)]))]));
}
