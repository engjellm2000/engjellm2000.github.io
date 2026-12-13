// Turns screencast frames, which arrive only when the page changes, into the
// list ffmpeg's concat demuxer reads: every frame stays on screen until the
// next one, the last until the end of the recording.

/** Seconds each frame stays on screen, in time order. */
export function frameDurations(frames, end) {
  const ts = frames.map((f) => f.t).sort((a, b) => a - b);
  return ts.map((t, i) => Math.max(0, (i + 1 < ts.length ? ts[i + 1] : end) - t));
}

const quote = (file) => `'${file.replace(/'/g, "'\\''")}'`;

/** ffconcat text; frames with no time are skipped, the last file is repeated as the format needs. */
export function concatList(files, durations) {
  const kept = files.map((f, i) => [f, durations[i]]).filter(([, d]) => d > 0);
  let out = "ffconcat version 1.0\n";
  for (const [f, d] of kept) out += `file ${quote(f)}\nduration ${d.toFixed(6)}\n`;
  if (kept.length) out += `file ${quote(kept[kept.length - 1][0])}\n`;
  return out;
}

/**
 * The recording's clock: maps the wall time (seconds) a frame was painted to
 * video time. A pause is cut out of the video; slow motion (rate < 1) lets a
 * scene that is too heavy to capture at full speed play slower in the browser
 * and still come out at normal speed. Calls must come in wall-time order.
 */
export function createClock(start) {
  const segments = [{ wall: start, video: 0, rate: 1 }];
  let rate = 1;
  let paused = false;
  const segmentAt = (w) => {
    let s = segments[0];
    for (const x of segments) { if (x.wall <= w) s = x; else break; }
    return s;
  };
  const videoAt = (w) => { const s = segmentAt(w); return s.video + (w - s.wall) * s.rate; };
  return {
    now: (w) => (w < start ? 0 : videoAt(w)),
    map(w) {
      if (w < start) return null;
      const s = segmentAt(w);
      return s.rate === 0 ? null : s.video + (w - s.wall) * s.rate;
    },
    pause(w) { if (!paused) { segments.push({ wall: w, video: videoAt(w), rate: 0 }); paused = true; } },
    resume(w) { if (paused) { segments.push({ wall: w, video: videoAt(w), rate }); paused = false; } },
    setRate(r, w) { if (!paused) segments.push({ wall: w, video: videoAt(w), rate: r }); rate = r; },
  };
}

/**
 * When the poster frame is taken: a time in seconds, or { key, after } for a
 * moment after a caption starts (scene lengths vary between recordings).
 */
export function posterTime(at, marks, end) {
  if (typeof at === "number") return at;
  if (at && typeof at === "object") {
    const mark = marks.find((m) => m.key === at.key);
    return mark ? mark.t + (at.after ?? 0) : end / 2;
  }
  return Math.min(end / 2, 8);
}
