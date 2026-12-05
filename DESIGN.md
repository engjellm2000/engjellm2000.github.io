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
