# Portfolio — Amisha Gupta

Multi-page portfolio (Swiss / International Style): Astro 5 static output with
ClientRouter view transitions, GSAP + ScrollTrigger for motion, Lenis smooth
scroll, hand-rolled CSS with custom-property theming (light/dark via
`data-theme` on `<html>`).

## Pages

- `/` — hero (statement + mailto CTA + About link) and featured project cards
- `/about` — manifesto, capabilities, experience/education (placeholders), CV
- `/work/[slug]` — case-study template, fully generated from
  `src/data/projects.ts`

## Plugging in real content

- **Projects are placeholders** — everything lives in `src/data/projects.ts`
  (see the header comment there). Set `cover`/`images` to real image paths to
  replace the generated SVG plates from `src/components/Plate.astro`.
  Section blocks (`text`/`columns`/`stats`/`plates`/`quote`) render in order;
  add/remove freely.
- Identity + contact live in `src/data/site.ts`; the LinkedIn link is a `#`
  placeholder. `public/amisha-gupta-cv.pdf` is a generated placeholder CV.

## Architecture contracts

- **Client router lifecycle**: `src/scripts/animations.ts` splits setup into
  persisted-chrome bindings (run once) and per-page motion re-run on
  `astro:page-load`; ScrollTriggers are killed on `astro:before-swap`.
  The header and cursor carry `transition:persist`.
- The router wipes runtime `<html>` attributes on swap — this covers the
  **class list as well as `data-theme`**, and both must be restored on
  `astro:after-swap` (`theme.ts` for the theme, `PERSISTENT_HTML_CLASSES` in
  `animations.ts` for `js`/`anim-ready`/`lenis`/`reduced-motion`/`grid-on`).
  Losing `js` alone silently kills the custom cursor and the rail (both are
  `display: none` without it) and restores the native cursor on every
  navigation. Add any new html-level state to that list.
- **Theme swap radial flood**: `theme.ts` runs a same-document View
  Transition and clips `::view-transition-new(root)` with a circle expanding
  from the toggle button. The clip is a **CSS** animation keyed off
  `--flood-x/y/r` (published on `:root` by `theme.ts`), NOT
  `root.animate({...}, { pseudoElement })` — WAAPI targeting of the
  view-transition pseudos is the fragile cross-engine path and has to be
  armed inside `vt.ready.then()`, where a miss leaves the snapshot unclipped
  and the flood starts from the wrong place. Keep the `var()` fallbacks: an
  unresolved custom property makes `clip-path` invalid at computed-value
  time and the reveal vanishes silently.
  The origin is published as a **percentage**, measured against the
  *snapshot containing block* — the large viewport (`100lvw`/`100lvh`,
  probed at click time), NOT `innerWidth`/`innerHeight`. The two agree on
  desktop, which is why raw px looked fine there, but on mobile
  `innerHeight` is the *small* viewport whenever a URL bar is showing, so a
  px origin landed short of the button and moved between taps as that bar
  retracted. Percentages resolve against the same box the browser clips
  with, so the origin holds in both viewport states. The radius must be
  measured against that box too, or a sliver of the old theme survives in
  the far corner. It's artifact-free ONLY because
  `html.theme-vt *:not(:root) { view-transition-name: none !important }`
  (in `global.css`) folds every named snapshot — the header, cursor, and
  project covers — back into the root snapshot so the clip reveals them
  uniformly; without it those named elements get their own un-clipped
  snapshots and the outgoing sun bleeds through the translucent header. The
  `!important` is required to beat Astro's inline `transition:name`/
  `transition:persist`. Names are neutralized ONLY under `html.theme-vt`, so
  router page-navigation morphs (the `cover-<slug>` shared element) are
  untouched. The sun⇄moon icon flips at the flood's origin rather than
  morphing (the API freezes the live page). Falls back to an `html.theming`
  color crossfade where the API is missing, and to an instant swap under
  `prefers-reduced-motion`.
- The header sun⇄moon icon sizes its core with `transform: scale()`, never
  the CSS `r`/`cx`/`cy` geometry properties — WebKit (Safari) ignores those
  as CSS, so the circle's radius must live in the SVG attribute. Same rule
  for any future animated SVG shapes.
- **Overlay z-stack**: grid overlay (240) → grain (250) → cursor (300). The
  cursor's `backdrop-filter: invert(1)` samples whatever is painted beneath
  it, so the grain must stay *below* it or the lens punches a clean hole
  through the texture. Both overlays carry `transition:persist`; the
  `html.theme-vt *:not(:root)` rule already folds them into the root
  snapshot during theme swaps.
- **The follower only ever follows.** A previous revision welded the ring
  onto hovered controls as their outline; it fought the magnetic pull, and
  its separate x/y tween outlived the hover and stranded the cursor at the
  button. Don't reintroduce a second owner of the cursor's position — if a
  state needs to move it, drive the existing `quickTo` functions.
- **Only one owner of a transform at a time**: the cursor's press writes
  `scale` while the travel stretch writes `scaleX`, so the press suspends
  the stretch (`pressed` flag) rather than racing it. Same principle drives
  `.cover-vel` — a wrapper GSAP never touches, because the inline transforms
  from the reveal (`[data-card-cover]`) and the hover tween (`.plate`) would
  beat any stylesheet rule for `--vel`.
- **Grain blend is per-theme and not negotiable to `overlay`.** `overlay`
  scales variation by `2×(1−backdrop)`, which on `#f4f1ec` is 0.086 — the
  texture lands below one 8-bit level at any opacity, which is why an
  earlier version was invisible. Paper uses `multiply`, dark uses
  `invert(1)` + `screen`. The tile is remapped to mean ≈0.85 / SD ≈0.18
  (`feFuncR/G/B`) with alpha flattened (`feFuncA`), because feTurbulence
  writes noise into alpha too; a mid-grey mean would drag the page ~18
  levels toward grey instead of ~6.
- **`--vel` is transform-only by design.** Scroll velocity must never reach
  `font-stretch` or any other layout property: reflowing display-size type
  every scroll frame visibly wrecks Lenis smoothness. The width axis animates
  exactly once, on the hero's intro settle, sequenced *after* the mask-lines
  land rather than alongside them.
- The footer wordmark is `nowrap` + `overflow: hidden`, so an over-wide
  `font-size` amputates the full stop instead of wrapping. The glyph run is
  ~9.56em; the binding case is a ~320px phone, where the gutter clamp floors
  at `1.25rem` and stops shrinking with the viewport.
- The rail is a **project index, not a page table of contents**: entries come
  from `[data-rail]` on the project cards, and `[data-rail-scope]` (the work
  section) gates its visibility, so it fades in with the first card and is
  gone before the contact panel fills the screen. Rebuilt per page and
  deliberately NOT persisted (contents are page-specific); pages without a
  work section simply get no rail. It shows **numbers only, never label
  text**: the rail sits in the left gutter, which is `4vw`, and a spelled-out
  name measures ~92px and overlaps the headline. Names survive as `title`
  tooltips. Anything added there must be width-budgeted against the gutter.
  It shows from **600px up**, not 1101px — the earlier gate hid it through the
  whole tablet range where the cards are still side-by-side. Between 600 and
  1100px the tick is dropped (`.rail-tick { display: none }`) so the bare
  number clears the shrinking gutter; 600px is the floor because below it the
  gutter clamp bottoms out and even a number would touch the content edge.
- Rail triggers need `onLeaveBack` as well as `onEnter`/`onEnterBack`.
  Scrolling forward into the next section clears the previous one, but
  scrolling back above the first section has no successor to do that, and
  the rail would keep showing a stale entry while you sit in the hero.
- Project cards ↔ project pages share `transition:name={cover-<slug>}` for
  the shared-element morph. Card covers must NOT be opacity-animated
  (morph-safety); only text uses `.fade-item`/`[data-reveal]`.
- Reveal targets are pre-hidden by CSS under `html.js`; a watchdog in
  `Layout.astro` un-hides everything if the module fails to boot. Keep that
  contract when adding animated elements (`.mask`/`.mask-line`,
  `.fade-item` + `[data-reveal]`).
- Motion is gated on `prefers-reduced-motion` and pointer capability;
  animate only transform/opacity (plus the `--w`/`--p` color-mix vars for the
  manifesto scrub and hero flow). The cursor has three states: a small accent
  dot, an inverting **ring** (`.is-active`, a masked `backdrop-filter:
  invert(1)` so only the stroke inverts), and the large "View" **lens** over
  `[data-cursor-view]` project images. The ring is deliberately scoped to the
  primary pill CTAs (`.btn` — "Get in touch" / "About me"), NOT every `a`/
  `button`: over nav links, the theme toggle, footer links etc. the cursor
  stays the dot. All three states stretch along the travel vector and rotate
  to point down it — on the lens that reads as a compass needle, and it is the
  effect to preserve. **Position is real-time** (`gsap.quickSetter`, zero lag —
  it feels welded to the pointer); only the stretch trails, at 0.4s, and that
  lag *is* the inertia. Don't reintroduce easing on the position — the
  follow-1:1 feel was an explicit ask.
- **Touch hit areas expand with `::before`, never padding.** Under
  `@media (pointer: coarse)` a global rule in `global.css` overlays every
  `.u-line` link with an invisible `::before` to reach ~44px. Padding would
  work against the design: the animated underline is an `::after` pinned to
  the element box, so growing the box drags the rule away from its text.
  `::before` is reserved for this. Controls with a visible box (the theme
  toggle, the Copy pill) just grow instead — the toggle takes a compensating
  negative margin so its icon keeps the same optical gap from the gutter.
- The hero's two micro labels (`Portfolio — 2026` / location + clock) stack
  below 640px. On one row the clock alone is ~204px of the ~335px available
  at 375px, so `space-between` wrapped both into a ragged three-line block.
  `.hero-clock` also needs `white-space: nowrap`: it's a flex row whose
  items are the label, the `<time>`, and the availability dot, and letting
  the text items wrap internally left the dot centred against a two-line box,
  stranded from the time it annotates.
- Single self-hosted variable font: `public/fonts/archivo-variable.woff2`
  (weight 100–900 + width 62.5–125%); `font-stretch` is part of the design
  language.
- Performance budget: < 60 KB gzipped JS total. Currently ~56.4 KiB gzipped (GSAP core
  + ScrollTrigger + Lenis + ClientRouter). Lighthouse 98–99 / 100 / 100 /
  100, CLS 0 — re-check after significant changes (`npm run build`, preview,
  Lighthouse).
- The hero title's click easter egg splits it into `.char` spans at runtime
  and sweeps a vertical band of accent color left→right across the whole
  block via the `--p` per-char var — chars release as the crest passes, so
  only the band is ever tinted. The crest is a horizontal **position**, not a
  character index: tint comes from each char's measured x, so columns light
  together across all three lines (index order zig-zags between lines and
  would read as a per-letter crawl). Positions are measured per click, so
  resizes and font swaps stay correct. The sweep decelerates to a stop ON the
  full stop — the block's rightmost point, so everything else is crossed on
  the way — which pops once as the crest lands (`scale`, the only movement in
  the effect) and keeps `.is-lit` for the session. No hover state. Keep the
  `aria-label` on the `h1` and `aria-hidden` on the mask spans if the copy
  changes.
- In dev builds, `window.gsap` / `window.ScrollTrigger` / `window.lenis` are
  exposed for console-driven testing (stripped from prod).

## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build
