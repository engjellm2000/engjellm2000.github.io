/** One-time (per session) terminal-style intro; any input skips it. Calls onDone when the curtain opens. */
import { useEffect, useState } from "react";
import { reducedMotion } from "../lib/env";

const LINES: [string, string][] = [
  ["$ docker compose up", ""], ["kafka", "ready"], ["postgres · redis", "ready"], ["10 services", "healthy"], ["portfolio", "live"],
];

function shouldPlay() {
  if (reducedMotion) return false;
  try {
    if (sessionStorage.getItem("fx-boot") === "1") return false;
    sessionStorage.setItem("fx-boot", "1");
  } catch { /* ignore */ }
  return true;
}
const PLAY = shouldPlay(); // decided once per page load (StrictMode-safe)

export function BootIntro({ onDone }: { onDone: () => void }) {
  const play = PLAY;
  const [shown, setShown] = useState(0);
  const [open, setOpen] = useState(false);
  const [gone, setGone] = useState(!play);

  useEffect(() => {
    if (!play) { onDone(); return; }
    document.documentElement.classList.add("fx-booting");
    const timers = LINES.map((_, i) => setTimeout(() => setShown(i + 1), 90 + i * 170));
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      setOpen(true);
      document.documentElement.classList.remove("fx-booting");
      onDone();
      setTimeout(() => setGone(true), 900);
    };
    timers.push(setTimeout(finish, 90 + LINES.length * 170 + 240));
    const evs = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
    evs.forEach((t) => addEventListener(t, finish, { once: true, passive: true }));
    return () => { timers.forEach(clearTimeout); evs.forEach((t) => removeEventListener(t, finish)); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (gone) return null;
  return (
    <div className={`fx-boot${open ? " open" : ""}`} aria-hidden="true">
      <div className="fx-boot-half fx-boot-top" />
      <div className="fx-boot-half fx-boot-bot" />
      <pre className="fx-boot-log">
        {LINES.slice(0, shown).map(([a, b]) => <span key={a}><b>{a}</b>{b && <em>{b}</em>}</span>)}
      </pre>
      <div className="fx-boot-bar"><i style={{ transform: `scaleX(${shown / LINES.length})` }} /></div>
    </div>
  );
}
