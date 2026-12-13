# Project videos — design

Approved in conversation on 2026-12-13 ("Captions, go ahead").

## Intent

Hiring managers and developers who read the portfolio rarely download and run the code. A short
video per project proves the system really runs and shows the part that was hard to build, in
under a minute, in the visitor's language.

## Goals

- One 45–60 second video for each running project: ShopClass/Pantreg, MITTE, BI Agent, and the
  bachelor-thesis marketplace if it still starts.
- Every frame is the real software running locally (evidence before claims).
- Silent, with captions in German, English and Albanian that follow the site's language switch.
- Shown in each project card without slowing the page.

## Non-goals

- Voice-over or music.
- A video for the returns case study (documents, not a running app).
- Changing the projects' own code beyond what is needed to run them locally.

## Anti-goals (failure even if it works)

- Footage of mock-ups presented as the running system.
- Personal data, real email addresses, API keys or secrets visible in a frame.
- Burned-in sentences that only one language can read.
- A video that plays by itself when the visitor asked for less motion.
- Video bytes downloaded before the visitor reaches or starts a video.

## Approaches considered

- **Narration**: silent with captions (chosen by the owner); the owner's own voice-over (most
  personal, but about 45 s to record per project and language, and no sound without a click);
  a synthetic voice (no effort, sounds generic).
- **Recording**: a scripted headless Chrome recorded through the DevTools screencast and encoded
  with ffmpeg (chosen: smooth, repeatable, re-recordable when a project changes); a manual screen
  recording (jittery, hard to redo); Playwright's built-in video (lower quality VP8, a new browser
  dependency).

## Design

**Shape of each video** (Pantreg as the example): title card with the project name and stack
(language-neutral) → the product in use (shopper flow) → how it works (that order's real events
lighting up the services) → the staff side → end card with the repository name.

**Recorder** (`video/` in this repository, not part of the site build): Node scripts drive Chrome
over the DevTools protocol at 1280×800 CSS px and 1.5× device scale (1920×1200 frames), draw a
visible cursor that moves and clicks like a person, type like a person, and capture screencast
frames with their timestamps. ffmpeg (from `ffmpeg-static`) turns the frames into a constant
30 fps H.264 MP4 plus a poster image. Caption text lives in one JSON per project with all three
languages and is written out as WebVTT files.

**On the site**: projects with a video get a first tab, "Video", selected by default. The poster
shows first; nothing downloads before playback (`preload="none"`). The video plays muted when at
least 60 % of it is on screen and the motion level is "full"; it pauses when it leaves the screen.
At motion levels "calm" (the OS asks for reduced motion) and "off" (the header switch) it waits
for the visitor's click. Captions come from `<track>` files for the current language and are drawn
in the site's own style over the video. Controls: play/pause, progress, fullscreen of the video
with its captions. Files live in `public/videos/` (MP4, poster, three VTT files per project).

## Left to the builder

Exact caption wording within the site's tone; scene timing; colours of the title cards within
DESIGN.md; which staff screens each video shows; file sizes (target under 6 MB per video).
