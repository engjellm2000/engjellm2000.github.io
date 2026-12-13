# Project videos

Records the short project videos the portfolio shows, from the real projects running locally.
Nothing here is part of the site build.

- Chrome (headless) is driven over the DevTools protocol: a visible cursor glides to what it clicks,
  text is typed letter by letter, page loads happen inside cuts.
- Screencast frames keep the time they were painted; ffmpeg turns them into a constant 30 fps
  H.264 MP4 (1920×1200, `+faststart`).
- The videos are silent. Captions live in `projects/<id>.captions.json` in German, English and
  Albanian and become `public/videos/<id>.<lang>.vtt`; only language-neutral text (names, stack,
  services, events) is ever drawn into the picture.

## Needs

- Node 22+, Google Chrome (`CHROME` to override the path)
- ffmpeg 6+ on PATH, in `FFMPEG`, or installed with `winget install Gyan.FFmpeg`
- the project itself running locally (see each `projects/<id>.mjs` header)

## Use

```bash
npm test                      # timing and caption logic
node record.mjs shopclass     # writes public/videos/shopclass.{mp4,jpg,de.vtt,en.vtt,sq.vtt}
```

Every run also writes one still per caption to `.frames/<id>-review/`: look through them for
personal data before publishing.
