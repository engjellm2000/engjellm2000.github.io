# Design

## Direction
Restrained, typographic, engineering-firm clarity. White surfaces, neutral greys, one blue accent (#2346e0), a dark contact section. No decoration that does not carry information.

## Type
System UI stack (Segoe UI Variable on Windows, SF on Apple). Monospace only for project indices, diagram labels and small technical notes.

## Structure
Header (name, nav, DE/EN/SQ switch, CV) → hero with "at a glance" facts → four project case studies (meta column + architecture diagram + challenge/solution/highlights) → skills grid → about with education, languages and working principles → dark contact with CV in all three languages → footer.

## Diagrams
Inline SVG in index.html, language-neutral labels, styled by the `.d-*` classes in styles.css.

## Interaction
Sticky header, active-section highlighting, mobile menu, subtle reveal on scroll; all motion disabled under prefers-reduced-motion.

## v3 additions
- Hero is a dark "live system lab": an SVG simulation of ShopClass (10 services around a Kafka bus) with three scenarios (order, duplicate webhook, fraud review) and a terminal-style event log. Logic in lab.js; autoplays once, ambient metrics events while idle, respects prefers-reduced-motion.
- Metrics strip with language shares and code size fetched live from the GitHub API (static fallback, 1 h session cache).
- Each project has tabs: architecture & results / real code excerpt (highlight.js, link to exact lines on GitHub).
- Command palette on Ctrl/Cmd+K. Header switches to a dark variant over the hero.
- Scroll-based fallbacks so nothing depends solely on IntersectionObserver.

## v4 motion layer (fx.js)
- Display type: Bricolage Grotesque (variable weight) for h1/h2/metrics; body stays system UI.
- Boot intro once per session (~1.2 s, skippable by any input).
- Hero canvas: events stream along Kafka-like "partition lanes"; cursor swirls them, click emits a burst, every lab event broadcasts its colour across the lanes.
- Kinetic headline: lines rise in, letters gain weight on load; letters near the cursor thin out (line breaks frozen so nothing reflows).
- Scroll-velocity stack band, animated data flow on every diagram edge, tilt + glare on diagrams/code, magnetic buttons, blend-mode cursor ring (fine pointers only).
- Contact canvas: event streams converge on the email button.
- prefers-reduced-motion: static frame, no boot/cursor/tilt. `?motion=1` forces motion for testing.

## v5 — React rebuild
- Same visual system (styles.css reused as global CSS), now React 19 + TypeScript + Vite.
- Hero lab is a real 3D scene (React Three Fiber): service slabs around a glowing Kafka bus, packets with comet tails, arrival shockwaves, bloom, floating sparkles, camera intro and pointer parallax. Vertical layout under 520 px.
- Tabs and the nav indicator use Motion layoutId pills; stack band is driven by scroll velocity; skill cards enter with a slight 3D rotation.
- Command palette rebuilt with cmdk. Smooth scrolling with Lenis (off for reduced motion).
- The 3D scene is lazy-loaded and renders only while visible.

## v5.1 — the universe
- One WebGL point cloud (15k points, 6.5k on phones) sits fixed behind the whole page. Every section names a shape with `data-station`; scrolling morphs the cloud from one shape to the next in a custom shader (each point starts its morph at its own moment, so shapes dissolve and re-form).
- Shapes come from the content: Kafka partition lanes (hero), a globe banded by the real language shares (metrics), a service ring around Kafka (ShopClass), a modular cube (MITTE), a funnel into one finding (BI Agent), a gateway hub with spokes (thesis), a BPMN flow (case study), six skill orbits, the initials "EM" (about) and a galaxy (contact).
- The cursor pushes points away; every lab event sends a coloured pulse through the cloud.
- Dark glass theme so the cloud shows through; a dark text halo keeps copy readable.
- Motion levels: full by default; the OS "reduce motion" setting only calms the large effects (smooth scroll, skew, camera sway); the header switch turns all motion off and is remembered.
