import { useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n/I18n";
import { LANGS } from "../i18n/strings";
import { motionLevel, type MotionLevel } from "../lib/env";
import { autoplayDecision, formatTime, ON_SCREEN, stateAfterSeek, type PlayerState } from "../lib/video";
import { Icon } from "./Icons";

/** Only one project video plays at a time. */
let playingNow: HTMLVideoElement | null = null;

const saveData = typeof navigator !== "undefined" && (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
/** Data saver counts like reduced motion: nothing starts by itself. */
const level: MotionLevel = saveData && motionLevel === "full" ? "calm" : motionLevel;

/**
 * A silent project video, recorded from the running project. Nothing is
 * downloaded until it plays; it plays by itself (muted) only with full motion
 * and once mostly on screen, and its captions follow the site's language.
 */
export function ProjectVideo({ id, title, duration }: { id: string; title: string; duration: number }) {
  const { t, lang } = useI18n();
  const figure = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const userPaused = useRef(false);
  const barToggle = useRef<HTMLButtonElement>(null);
  /** Set when the big button is pressed from the keyboard: it goes away while playing, so focus moves to the bar. */
  const focusBar = useRef(false);
  const [state, setState] = useState<PlayerState>("idle");
  const [started, setStarted] = useState(false);
  const [cue, setCue] = useState("");
  const [time, setTime] = useState(0);
  const [total, setTotal] = useState(duration);

  const play = (byVisitor: boolean) => {
    const v = video.current;
    if (!v) return;
    if (byVisitor) userPaused.current = false;
    if (playingNow && playingNow !== v) playingNow.pause();
    playingNow = v;
    // A refused start (autoplay blocked, e.g. in low-power mode) leaves the play button up.
    v.play().catch(() => {
      focusBar.current = false;
      if (v.paused) setState(v.currentTime > 0 ? "paused" : "idle");
    });
  };
  const pause = (byVisitor: boolean) => {
    if (byVisitor) userPaused.current = true;
    video.current?.pause();
  };
  const toggle = () => (state === "playing" ? pause(true) : play(true));

  useEffect(() => {
    const el = figure.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => {
      const v = video.current;
      if (!v) return;
      const decision = autoplayDecision(level, entry.intersectionRatio, userPaused.current);
      if (decision === "play" && v.paused && !v.ended) play(false);
      else if (decision === "pause" && !v.paused) pause(false);
    }, { threshold: [0, ON_SCREEN, 1] });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (state === "playing" && focusBar.current) {
      focusBar.current = false;
      barToggle.current?.focus();
    }
  }, [state]);

  // Captions: the current language's track feeds the overlay; the others stay off.
  useEffect(() => {
    const v = video.current;
    if (!v || !started) return;
    let current: TextTrack | null = null;
    for (const track of Array.from(v.textTracks)) {
      if (track.language === lang) { track.mode = "hidden"; current = track; } else track.mode = "disabled";
    }
    if (!current) return;
    const track = current;
    const show = () => setCue((track.activeCues?.[0] as VTTCue | undefined)?.text ?? "");
    show();
    track.addEventListener("cuechange", show);
    return () => track.removeEventListener("cuechange", show);
  }, [lang, started]);

  const fullscreen = () => {
    const v = video.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (document.fullscreenElement) { void document.exitFullscreen(); return; }
    if (figure.current?.requestFullscreen) { figure.current.requestFullscreen().catch(() => {}); return; }
    if (v?.webkitEnterFullscreen) {
      // iPhone: only the native player goes full screen, and it draws the captions itself.
      for (const track of Array.from(v.textTracks)) track.mode = track.language === lang ? "showing" : "disabled";
      v.addEventListener("webkitendfullscreen", () => {
        for (const track of Array.from(v.textTracks)) if (track.language === lang) track.mode = "hidden";
      }, { once: true });
      v.webkitEnterFullscreen();
    }
  };

  const label = state === "playing" ? t("video.pause") : state === "ended" ? t("video.replay") : t("video.play");
  const icon = state === "playing" ? "pause" : state === "ended" ? "replay" : "play";

  return (
    <figure ref={figure} className={`pvideo is-${state}${started ? " is-started" : ""}`}>
      <div className="pvideo-stage">
        <div className="pvideo-frame">
          <video
            ref={video}
            muted
            playsInline
            preload="none"
            disablePictureInPicture
            aria-label={`${t("video.label")}: ${title}`}
            onClick={toggle}
            onPlay={() => { setStarted(true); setState("playing"); }}
            onPause={(e) => setState(e.currentTarget.ended ? "ended" : "paused")}
            onEnded={() => { setState("ended"); setCue(""); }}
            onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => { if (Number.isFinite(e.currentTarget.duration)) setTotal(e.currentTarget.duration); }}
          >
            <source src={`/videos/${id}.mp4`} type="video/mp4" />
            {LANGS.map((l) => <track key={l} kind="captions" srcLang={l} label={l.toUpperCase()} src={`/videos/${id}.${l}.vtt`} />)}
          </video>
          {!started && <img className="pvideo-poster" src={`/videos/${id}.jpg`} alt="" loading="lazy" decoding="async" width={1280} height={800} />}
          {state !== "playing" && (
            <button
              type="button"
              className="pvideo-big"
              // A click from Enter or Space has detail 0.
              onClick={(e) => { focusBar.current = e.detail === 0; play(true); }}
              aria-label={`${label}: ${title}`}
            >
              <Icon name={icon} />
              {state === "idle" && <span>{formatTime(duration)}</span>}
            </button>
          )}
          <div className="pvideo-bar">
            <button ref={barToggle} type="button" className="pvideo-btn" onClick={toggle} aria-label={label}><Icon name={icon} /></button>
            <input
              className="pvideo-seek"
              type="range"
              min={0}
              max={1000}
              value={total ? Math.round((time / total) * 1000) : 0}
              aria-label={t("video.seek")}
              aria-valuetext={`${formatTime(time)} / ${formatTime(total)}`}
              onChange={(e) => {
                const v = video.current;
                if (!v) return;
                if (!started) play(true);
                v.currentTime = (Number(e.currentTarget.value) / 1000) * total;
                setTime(v.currentTime);
                setState(stateAfterSeek);
              }}
            />
            <span className="pvideo-time">{formatTime(time)} / {formatTime(total)}</span>
            <button type="button" className="pvideo-btn" onClick={fullscreen} aria-label={t("video.fullscreen")}><Icon name="expand" /></button>
          </div>
        </div>
        {started && <p className="pvideo-caption" lang={lang}>{cue}</p>}
      </div>
      <figcaption className="pvideo-note">{t("video.note")}</figcaption>
    </figure>
  );
}
