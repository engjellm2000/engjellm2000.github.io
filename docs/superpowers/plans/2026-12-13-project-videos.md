# Project Videos Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A short, silent, captioned video of each running project, recorded from the real software and shown in its project card.

**Architecture:** A recorder in `video/` drives headless Chrome over the DevTools protocol, captures screencast frames with their timestamps and encodes them with ffmpeg into constant-30 fps MP4s, a poster and WebVTT captions in three languages. The site gets a `ProjectVideo` component in a new first "Video" tab that plays muted only when visible at motion level "full".

**Tech Stack:** Node 22 (built-in WebSocket and `node --test`), Chrome, `ffmpeg-static`; React 19 + TypeScript + Vite (the site).

**Spec:** `docs/superpowers/specs/2026-12-13-project-videos-design.md`

## Global Constraints

- Silent; captions in German, English and Albanian (`de`, `en`, `sq`).
- 45–60 s per video, target under 6 MB; 1280×800 CSS px at 1.5× device scale (1920×1200), 30 fps H.264 (`yuv420p`, `+faststart`).
- Every frame is the real software running locally; no personal data, real email addresses, API keys or secrets in any frame.
- Burned-in text is language-neutral (names, stack, service and event names); sentences go in captions.
- Site files: `public/videos/<id>.mp4`, `public/videos/<id>.jpg` (poster), `public/videos/<id>.<lang>.vtt`; ids are the project ids in `src/data/projects.ts`.
- `preload="none"`; autoplay only at motion level "full" with ≥ 60 % of the video on screen; pause when it leaves the screen.
- No commits or pushes unless the owner asks: a push to `main` deploys the site.

## Review Focus

1. A visitor pauses a video, scrolls away and back: it stays paused (only videos that started themselves resume). Test: `autoplayDecision` in Task 7.
2. A visitor switches language while a video plays: the captions change at once, the video keeps playing. Check: Task 8 step 3.
3. Motion "calm" or "off": nothing plays by itself; a click plays. Test: `autoplayDecision` in Task 7.
4. A phone at 390 px: video, captions and controls fit without overflow and captions stay readable. Check: Task 8 step 2.
5. Keyboard: ArrowLeft/ArrowRight move across all three tabs and wrap. Test: `nextTab` in Task 7.

---

### Task 1: Recorder core

**Files:**
- Create: `video/package.json` (private, `"type": "module"`, devDependency `ffmpeg-static`, script `"test": "node --test test/"`)
- Create: `video/lib/timeline.mjs`, `video/lib/captions.mjs`, `video/lib/cdp.mjs`, `video/lib/recorder.mjs`, `video/lib/encode.mjs`
- Test: `video/test/timeline.test.mjs`, `video/test/captions.test.mjs`

**Interfaces:**
- Produces: `frameDurations(frames: {t: number}[], end: number): number[]` (seconds each frame stays on screen; the last frame lasts until `end`); `concatList(files: string[], durations: number[]): string` (ffmpeg concat-demuxer text, last file repeated as the format requires); `toVtt(cues: {start, end, text}[]): string`; `buildCues(marks: {t, key}[], texts: Record<key, {de,en,sq}>, end: number, lang): {start,end,text}[]` (a cue runs from its mark to the next mark or `end`; a `null` key ends the previous cue); `launchChrome({width: 1280, height: 800, scale: 1.5})` → `{send, evaluate, go, close}`; `startRecording(cdp, dir)` → `{now(): number, pause(), resume(), stop(): Promise<{file, t}[]>}` where `t` is video time (paused intervals removed); `encode(dir, frames, end, outMp4)` and `poster(mp4, atSeconds, outJpg)`.

- [ ] **Step 1:** Tests: `frameDurations([{t:0},{t:0.5},{t:0.6}], 1.6)` → `[0.5, 0.1, 1.0]`; frames sorted by `t`; a duplicate `t` gets 0 and is dropped by `concatList`. `toVtt` starts with `WEBVTT`, formats `00:00:01.500 --> 00:00:04.000`, escapes `<` and `&`. `buildCues` with marks `a@1, b@4, null@7` and end 9 → two cues `1–4`, `4–7`.
- [ ] **Step 2:** Run `npm test` in `video/` → FAIL (modules missing).
- [ ] **Step 3:** Implement. Recorder: `Page.startScreencast` (jpeg, quality 92, everyNthFrame 1), acknowledge each frame, save `frame-00001.jpg`…, time from `metadata.timestamp`; paused frames are acknowledged and dropped. Encoder: concat demuxer → `-vf fps=30,format=yuv420p -c:v libx264 -preset slow -crf 26 -movflags +faststart`.
- [ ] **Step 4:** `npm test` → PASS. Smoke: record a local page with a moving box for 3 s; `ffprobe` reports ~3.0 s, 30 fps, 1920×1200.

### Task 2: Stage — how a person would use the page

**Files:** Create `video/lib/stage.mjs`, `video/cards/card.html`, `video/record.mjs`

**Interfaces:**
- Consumes: Task 1.
- Produces: `stage` with `go(url)`, `moveTo(selector, ms?)`, `click(selector)`, `type(selector, text, cps?)`, `scrollTo(selectorOrY, ms?)`, `wait(ms)`, `caption(key | null)`, `cut(async fn)` (runs `fn` with recording paused), `card({title, stack, footer?}, ms)`; `video/record.mjs <id>` loads `video/projects/<id>.mjs` (`export async function scenes(stage)`) and `video/projects/<id>.captions.json`, records, and writes `public/videos/<id>.mp4`, `.jpg` and three `.vtt`.
- The cursor is an injected arrow that eases to targets and pulses on click; it is re-injected after every navigation. Cards use the site's colours (dark glass, accent `#2346e0`) and Bricolage Grotesque.
- [ ] **Step 1:** Record a 10 s demo of a local page (type into a field, click a button, scroll, a card) and look at five frames: cursor visible, text appears letter by letter, no white flash between pages.

### Task 3: ShopClass / Pantreg video

**Files:** Create `video/projects/shopclass.mjs`, `video/projects/shopclass.captions.json`; output `public/videos/shopclass.*`

- [ ] **Step 1:** Scenes against the local Compose stack (storefront :3000): title card → home → search → product → cart → cash-on-delivery checkout as a guest (test data only) → order tracking → how it works: an event-flow page built from that order's real outbox events (services around a Kafka bus, each event lighting its producer and consumers in time order) → staff side in the admin console (a test admin whose header shows no real email) → end card. Long waits go in `cut()`.
- [ ] **Step 2:** Captions (de/en/sq) for each scene, at most two short lines each.
- [ ] **Step 3:** Record; check 45–60 s, < 6 MB, and frames at every caption change for personal data.

### Task 4: MITTE video

- [ ] **Step 1:** Clone `engjellm2000/mitte-marketplace` to `C:\dev\mitte-marketplace`; run the local-staging Compose files (ports 18080/18081, so nothing clashes with the Pantreg stack) with `.env.local-staging` from its example and random local secrets; seed the demo catalogue.
- [ ] **Step 2:** Scenes: storefront → shopping assistant answering from the live catalogue → product → cart → checkout as far as runs locally (Stripe only with the owner's test keys) → OMS → end card. Captions; record; checks as Task 3.

### Task 5: BI Agent video

- [ ] **Step 1:** Clone `engjellm2000/data-analyst-agent` to `C:\dev\data-analyst-agent`; Python 3.12 venv; synthetic demo on `127.0.0.1:8000`.
- [ ] **Step 2:** Scenes: run an analysis → detector finds the anomalies → bounded investigation with its read-only SQL → findings with evidence, assumptions and limits → export → end card. Captions; record; checks as Task 3.

### Task 6: Thesis marketplace

- [ ] **Step 1:** Clone `engjellm2000/ecommerce-app` to `C:\dev\ecommerce-app`; read how it starts. Time-box getting it running locally to one attempt per documented path. If it runs, video as Task 3; if not, report what blocks it and leave its card without a video.

### Task 7: Video in the project cards

**Files:**
- Create: `src/lib/video.ts`, `src/data/videos.ts`, `src/components/ProjectVideo.tsx`, `tests/video.test.ts`
- Modify: `src/components/Projects.tsx`, `src/i18n/strings.ts`, `src/styles.css`, `package.json` (`"test": "node --test tests/"`)

**Interfaces:**
- Produces: `autoplayDecision(level: MotionLevel, visibleRatio: number, userPaused: boolean): "play" | "pause" | "hold"` ("play" only for `full`, ratio ≥ 0.6 and not user-paused; "pause" when ratio < 0.6; otherwise "hold"); `nextTab<T>(tabs: T[], current: T, key: string): T | null` (ArrowRight/ArrowLeft, wrapping); `VIDEOS: Partial<Record<string, {duration: number}>>` keyed by project id; strings `tabs.video`, `video.play`, `video.pause`, `video.fullscreen`, `video.label` in all three languages.
- [ ] **Step 1:** Tests in `tests/video.test.ts` (imports `../src/lib/video.ts`; `video.ts` has only type imports): full+0.7+not paused → play; full+0.7+user paused → hold; calm+1 → hold; off+1 → hold; full+0.3 → pause; `nextTab(["video","arch","code"], "code", "ArrowRight")` → "video"; "video"+"ArrowLeft" → "code"; other keys → null.
- [ ] **Step 2:** `npm test` → FAIL; implement; → PASS.
- [ ] **Step 3:** `ProjectVideo`: poster + play button first; `preload="none"`, `muted`, `playsInline`; IntersectionObserver thresholds `[0, 0.6]` feeding `autoplayDecision`; three `<track kind="captions">` set to `hidden`, the current language's cues drawn in an overlay via `cuechange`; play/pause, progress, fullscreen of the wrapper. The "Video" tab comes first and is selected by default for projects in `VIDEOS`.

### Task 8: Check the site

- [ ] **Step 1:** `npm test`, `npm run build` clean.
- [ ] **Step 2:** Dev server at 1440 and 390 px: each card shows its poster, plays muted when scrolled into view, pauses when scrolled away; no horizontal overflow; captions readable.
- [ ] **Step 3:** Switch DE → EN → SQ during playback: captions follow; `?motion=0`: nothing plays by itself; keyboard through the tabs and the play button.
- [ ] **Step 4:** Network: no `.mp4` request before a video plays.
