/**
 * Theme toggle: the new theme RADIATES out from the toggle button as an
 * expanding circle (View Transitions API, same-document).
 *
 * The trick that makes it clean: while `html.theme-vt` is set, every element
 * with its own `view-transition-name` (header, cursor, project covers) is
 * neutralized to `none` (see global.css), so the whole page collapses into a
 * single root snapshot that the clip-path reveals uniformly. Without that,
 * those named elements get their own snapshots the root clip never touches —
 * which is what left the outgoing sun bleeding through the translucent header.
 * The sun⇄moon icon rides the wavefront: it flips as the flood passes its
 * origin (the button) rather than morphing, because the API freezes the live
 * page during the transition.
 *
 * Falls back to a plain color crossfade (`html.theming`) where the API is
 * missing, and to an instant swap under prefers-reduced-motion.
 *
 * The toggle button lives in the persisted header, so this binds once.
 */
const root = document.documentElement;
let themingTimer: ReturnType<typeof setTimeout>;

function applyTheme(next: string) {
  root.dataset.theme = next;
  localStorage.setItem('ag-theme', next);
}

// the router swaps <html> attributes with the incoming document's, which
// wipes the runtime data-theme — restore it right after every swap
document.addEventListener('astro:after-swap', () => {
  const stored =
    localStorage.getItem('ag-theme') ||
    (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  root.dataset.theme = stored;
});

document.querySelector('[data-theme-toggle]')?.addEventListener('click', (e) => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    applyTheme(next);
    return;
  }

  // no View Transitions API → plain crossfade: arm the transitions, flip the
  // theme, disarm once it settles
  if (!document.startViewTransition) {
    root.classList.add('theming');
    applyTheme(next);
    clearTimeout(themingTimer);
    themingTimer = setTimeout(() => root.classList.remove('theming'), 650);
    return;
  }

  /* Radial flood: expand a circle from the toggle to the farthest corner.
     The origin is published as custom properties and the animation itself
     lives in CSS (see `theme-flood` in global.css) rather than being driven
     by `root.animate({...}, { pseudoElement })`.

     That matters: WAAPI targeting of the `::view-transition-*` pseudos is
     the fragile path across engines, and it also has to be armed inside
     `vt.ready.then()`, so any hiccup there leaves the new snapshot unclipped
     and the flood plays from the wrong place — or not at all. A CSS
     animation is attached by the style engine the moment the pseudo tree
     exists, with no timing hook to miss.

     The clip resolves against the SNAPSHOT CONTAINING BLOCK, and that is
     NOT `innerWidth`/`innerHeight` — it's the *large* viewport (`100lvw` ×
     `100lvh`), the size the page would be with any retractable browser UI
     hidden. On desktop the two agree, which is why raw px worked there; on
     mobile they don't. With a URL bar on screen `innerHeight` is the
     *small* viewport, so a px origin measured against it lands short of
     where the pseudo puts it and the flood starts somewhere other than the
     button — and because that bar retracts as you scroll, `innerHeight`
     also changes between taps while the snapshot block does not.

     So measure the large viewport and publish the origin as a PERCENTAGE
     of it. Percentages resolve against the same box the browser clips
     with, so the origin is correct in both viewport states and immune to
     the bar sliding in or out mid-transition. */
  const probe = document.createElement('div');
  probe.style.cssText =
    'position:fixed;top:0;left:0;width:100lvw;height:100lvh;visibility:hidden;pointer-events:none';
  document.body.append(probe);
  const box = probe.getBoundingClientRect();
  probe.remove();
  // lvw/lvh are Baseline-wide now, but fall back to the layout viewport
  // (clientWidth/Height, which excludes scrollbars) if they resolve to 0
  const vw = box.width || root.clientWidth;
  const vh = box.height || root.clientHeight;

  /* Guarded so a non-finite rect (a header caught mid transform, say) falls
     back to the centre instead of producing an invalid clip-path, which
     would drop the effect entirely. */
  const btn = (e.currentTarget as HTMLElement).getBoundingClientRect();
  let x = btn.left + btn.width / 2;
  let y = btn.top + btn.height / 2;
  if (!Number.isFinite(x) || !Number.isFinite(y) || (x === 0 && y === 0)) {
    x = vw / 2;
    y = vh / 2;
  }
  // clamp into the viewport: an off-screen origin reads as "it came from
  // nowhere", and the radius below would be wrong for the visible area
  x = Math.min(Math.max(x, 0), vw);
  y = Math.min(Math.max(y, 0), vh);

  // reach the farthest corner of the snapshot block, not of innerHeight —
  // undershooting here leaves a sliver of the old theme in the far corner
  const radius = Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y));

  root.style.setProperty('--flood-x', `${(x / vw) * 100}%`);
  root.style.setProperty('--flood-y', `${(y / vh) * 100}%`);
  root.style.setProperty('--flood-r', `${radius}px`);

  root.classList.add('theme-vt'); // neutralizes named snapshots + scopes the CSS
  const vt = document.startViewTransition(() => applyTheme(next));
  vt.finished.finally(() => root.classList.remove('theme-vt'));
});
