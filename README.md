# engjellm2000.github.io

Portfolio of **Engjëll Mustafa** — software developer (backend & full-stack). Live: https://engjellm2000.github.io

## Stack

- **React 19 + TypeScript**, bundled with **Vite**
- **Three.js via React Three Fiber** (+ drei, postprocessing) for the interactive 3D model of ShopClass in the hero
- **Motion** for layout animations, scroll-velocity effects and springs; **Lenis** for smooth scrolling
- **cmdk** command palette (Ctrl/Cmd + K), **zustand** for the lab engine and live GitHub data
- **highlight.js** (core + Go, Python, TypeScript) for the code excerpts
- Trilingual UI (German, English, Albanian) through a small typed i18n context

## Structure

```
src/
  lab/          scenario engine (time-based, renderer-agnostic) + 3D scene + lab UI
  effects/      event-stream canvas, kinetic headline, cursor/magnetic/tilt, boot intro, smooth scroll
  components/   page sections, diagrams, command palette
  i18n/         typed dictionaries (DE/EN/SQ) and the language context
  lib/          environment helpers, GitHub API store with fallback and session cache
  data/         projects, skills and real code excerpts (linked to exact lines on GitHub)
public/         CVs (HTML sources + PDFs), the business-analysis case study, static assets
```

## Develop

```bash
npm install
npm run dev      # http://localhost:4173
npm run build    # type-check + production build into dist/
```

`?lang=de|en|sq` selects the language, `?motion=1` forces animations even when the system asks for reduced motion.

Deployment: every push to `main` builds and publishes `dist/` through GitHub Actions (`.github/workflows/deploy.yml`).
