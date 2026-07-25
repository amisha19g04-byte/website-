/**
 * All motion lives here, structured for Astro's client router:
 *
 *   - setup that binds to persisted elements (Lenis, cursor, header)
 *     runs ONCE at module load;
 *   - everything tied to page content re-runs on every `astro:page-load`
 *     (which also fires on first load), after `astro:before-swap` kills
 *     the previous page's ScrollTriggers.
 *
 * Everything but the clock/copy utilities is skipped under
 * prefers-reduced-motion; pointer-chasing effects also need a fine pointer.
 * Only transform/opacity are animated (plus the --w color-mix var).
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

const root = document.documentElement;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ------------------------------------------------- always-on utilities */

const clockFmt = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
  timeZone: 'Asia/Kolkata',
});

/* weekday/hour in IST regardless of the visitor's own zone — same source of
   truth as the clock, so the dot can never disagree with the time beside it */
const availFmt = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  hour: 'numeric',
  hour12: false,
  timeZone: 'Asia/Kolkata',
});

function tickClock() {
  const now = new Date();
  document.querySelectorAll<HTMLTimeElement>('[data-local-time]').forEach((el) => {
    el.textContent = `${clockFmt.format(now)} IST`;
    el.dateTime = now.toISOString();
  });

  const dot = document.querySelector<HTMLElement>('[data-avail]');
  if (!dot) return;
  const parts = availFmt.formatToParts(now);
  const weekday = parts.find((p) => p.type === 'weekday')?.value ?? '';
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? -1);
  const open =
    !['Sat', 'Sun'].includes(weekday) && hour >= 10 && hour < 19;
  dot.classList.toggle('is-open', open);
  const label = document.querySelector('[data-avail-text]');
  if (label)
    label.textContent = open ? '— available now' : '— outside working hours';
}

setInterval(tickClock, 1000);

function initCopyEmail() {
  const btn = document.querySelector<HTMLButtonElement>('[data-copy-email]');
  if (!btn || btn.dataset.bound) return;
  btn.dataset.bound = '1';
  let timer: ReturnType<typeof setTimeout>;
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copyEmail ?? '');
      // restart the pop even on a rapid second click
      btn.classList.remove('is-copied');
      void btn.offsetWidth;
      btn.classList.add('is-copied');
      clearTimeout(timer);
      timer = setTimeout(() => btn.classList.remove('is-copied'), 2000);
    } catch {
      /* clipboard unavailable — mailto link still works */
    }
  });
}

root.classList.add('anim-ready'); // cancels the Layout watchdog

/* ------------------------------------------------- persistent chrome */

/* The client router replaces <html>'s attributes on swap, which wipes every
   class added at runtime — exactly the hazard theme.ts already works around
   for `data-theme`, but the class list was never restored alongside it.
   Losing them is not cosmetic:
     - `js`           → `.cursor` and `.rail` are `display: none` without it,
                        so the custom cursor vanished on every navigation and
                        the native one came back (`cursor: none` is also
                        scoped to html.js), and reveal targets stopped being
                        pre-hidden;
     - `lenis`        → `scroll-behavior: auto` is lost and native smooth
                        scrolling starts fighting Lenis;
     - `anim-ready`   → the Layout watchdog's cancel flag;
     - `grid-on`      → grid mode silently switched itself off mid-session.
   `scrolled` is deliberately absent: onScrollState recomputes it. Restored on
   `astro:after-swap`, which runs before the new snapshot is captured, so the
   swap never paints an un-classed frame. */
const PERSISTENT_HTML_CLASSES = ['js', 'anim-ready', 'lenis', 'reduced-motion', 'grid-on'];
let retainedClasses: string[] = [];

document.addEventListener('astro:before-swap', () => {
  retainedClasses = PERSISTENT_HTML_CLASSES.filter((c) => root.classList.contains(c));
});
document.addEventListener('astro:after-swap', () => {
  if (retainedClasses.length) root.classList.add(...retainedClasses);
});

let lenis: Lenis | null = null;
/* survives client-router navigation, resets on reload — once the hero's
   flow easter egg has run, its full stop stays lit for the session */
let stopLit = false;

/* Cross-page hash landing: the client router swaps the page but does NOT
   scroll to a "/#work"/"/#contact" target — so a nav link followed from any
   page other than home dumps you at the top. Land on the section ourselves
   (also covers deep-links to a hash). Instant, like a normal anchor jump;
   the target may be off-screen so smooth would be jarring.

   Lenis tracks document height via its own ResizeObserver, which hasn't
   recomputed for the newly-swapped (taller) page yet at this point — so
   `scrollTo` clamps to the OLD page's stale limit and undershoots. Force a
   synchronous `resize()` first so the limit reflects the new page.

   Bound to `astro:after-swap`, NOT `astro:page-load`: after-swap fires
   synchronously inside the router's view-transition update callback, before
   the browser captures the "new page" snapshot for the crossfade — same
   reason theme.ts restores data-theme there. Landing before that capture
   means the transition snapshots the page already scrolled to the target,
   instead of animating in the top of the page and only then jumping — which
   was flashing a sliver of whatever sat at the old scroll-0 fold (e.g. the
   last project card's cover) for a frame before the jump corrected it. */
function landOnHash() {
  if (reduceMotion || !location.hash) return;
  const target = document.querySelector<HTMLElement>(location.hash);
  if (!target) return;
  if (lenis) {
    lenis.resize();
    lenis.scrollTo(target, { immediate: true, force: true });
  } else {
    target.scrollIntoView();
  }
  // the hash did its one job (landing here) — drop it so the URL doesn't
  // stay pinned to #contact/#work as the visitor scrolls elsewhere
  // (replaceState, not pushState: no extra back-button entry)
  history.replaceState(null, '', location.pathname + location.search);
}
document.addEventListener('astro:after-swap', landOnHash);

function onScrollState(scroll: number, direction: number) {
  root.classList.toggle('scrolled', scroll > 160);

  /* progress hairline under the header — transform only, no layout */
  const limit = document.documentElement.scrollHeight - window.innerHeight;
  const progress = limit > 0 ? Math.min(1, Math.max(0, scroll / limit)) : 0;
  root.style.setProperty('--progress', String(progress));

  const header = document.querySelector('[data-header]');
  if (!header) return;
  // hidden once we're past the fold AND scrolling down. Mirror the state onto
  // <html> so the detached progress hairline (Layout.astro) can slide up to the
  // viewport edge as the header retracts, instead of vanishing with it.
  const hidden = scroll >= 400 && direction === 1;
  header.classList.toggle('is-hidden', hidden);
  root.classList.toggle('nav-hidden', hidden);
}

/* Scroll velocity → `--vel`, consumed as a pure transform by .cover-vel (see
   global.css). Normalized against a reference speed and clamped, so the
   stretch tops out instead of scaling with however hard the wheel was spun.
   Decays toward 0 on its own: Lenis stops emitting `scroll` once motion
   settles, so without the idle decay the covers would stay stretched. */
let velRaf = 0;
let vel = 0;

function setVelocity(raw: number) {
  // Lenis reports velocity as px-per-frame (tens on a hard flick), not px/s
  const target = Math.min(1, Math.abs(raw) / 70);
  if (target > vel) vel = target;
  if (velRaf) return;
  const decay = () => {
    vel *= 0.9;
    root.style.setProperty('--vel', vel.toFixed(4));
    if (vel > 0.001) velRaf = requestAnimationFrame(decay);
    else {
      root.style.setProperty('--vel', '0');
      velRaf = 0;
    }
  };
  velRaf = requestAnimationFrame(decay);
}

function bindMagnetic(scope: ParentNode) {
  if (!finePointer || reduceMotion) return;
  scope.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
    if (el.dataset.magneticBound) return;
    el.dataset.magneticBound = '1';
    // data-magnetic="0.12" tones the pull down (buttons); default suits links
    const strength = parseFloat(el.dataset.magnetic || '') || 0.35;
    const xTo = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3' });
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * strength);
      yTo((e.clientY - r.top - r.height / 2) * strength);
    });
    el.addEventListener('mouseleave', () => {
      xTo(0);
      yTo(0);
    });
  });
}

/* Press G for the grid. Persistent chrome — bound once, and the overlay
   carries transition:persist so the on-state survives navigation. */
function initGridMode() {
  const hint = document.querySelector<HTMLElement>('[data-grid-hint]');

  // one-time nudge that the shortcut exists, on the first visit only
  if (hint && !localStorage.getItem('ag-grid-hint')) {
    setTimeout(() => hint.classList.add('is-shown'), 3200);
    setTimeout(() => hint.classList.remove('is-shown'), 9200);
  }

  window.addEventListener('keydown', (e) => {
    if (e.key !== 'g' && e.key !== 'G') return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    // don't hijack the key while someone is typing
    const el = document.activeElement;
    if (
      el instanceof HTMLInputElement ||
      el instanceof HTMLTextAreaElement ||
      (el instanceof HTMLElement && el.isContentEditable)
    )
      return;
    root.classList.toggle('grid-on');
    if (hint) {
      hint.classList.remove('is-shown');
      localStorage.setItem('ag-grid-hint', '1');
    }
  });
}

/* Project rail — an index of the featured work, not a whole-page table of
   contents. It counts you through the projects and is only present while
   you're actually among them: `[data-rail-scope]` (the work section) drives
   the visibility, so it fades in as the first card arrives and is gone again
   by the time the contact panel fills the screen.

   Rebuilt per page from `[data-rail]`, and the ScrollTriggers are created
   here (inside the per-page phase) so the astro:before-swap sweep kills
   them. Pages with no work section simply get no rail. */
function buildRail() {
  const nav = document.querySelector<HTMLElement>('[data-rail-nav]');
  if (!nav) return;
  nav.innerHTML = '';
  nav.classList.remove('is-visible');
  const sections = [...document.querySelectorAll<HTMLElement>('[data-rail]')];
  if (!sections.length) return;

  const scope = document.querySelector<HTMLElement>('[data-rail-scope]');
  if (scope)
    ScrollTrigger.create({
      trigger: scope,
      // in slightly before the first card lands, out as the section leaves —
      // the rail should never still be on screen over the contact panel
      start: 'top 70%',
      end: 'bottom 20%',
      onToggle: (self) => nav.classList.toggle('is-visible', self.isActive),
    });

  sections.forEach((section, i) => {
    const item = document.createElement('span');
    item.className = 'rail-item';
    /* Number only — no word. The rail lives in the left gutter, which is
       `4vw` (≈37px of usable room at the 1100px breakpoint where the rail
       first appears, and never more than ~48px). A spelled-out label like
       "EXPERIENCE" measures ~92px and simply overlaps the headline. The
       section name is still announced by the section itself; the rail's job
       is position, not naming. */
    item.innerHTML =
      `<span class="rail-num">${String(i + 1).padStart(2, '0')}</span>` +
      `<span class="rail-tick"></span>`;
    item.title = section.dataset.rail ?? '';
    nav.append(item);

    const activate = () => {
      nav.querySelectorAll('.rail-item').forEach((n) => n.classList.remove('is-active'));
      item.classList.add('is-active');
    };
    ScrollTrigger.create({
      trigger: section,
      start: 'top 55%',
      end: 'bottom 45%',
      onEnter: activate,
      onEnterBack: activate,
      /* Scrolling forward into the next section clears this one (activate()
         is exclusive), but scrolling back ABOVE the first section has no
         successor to do that — without this the rail kept showing whichever
         entry was last active while you sat in the hero. */
      onLeaveBack: () => item.classList.remove('is-active'),
    });
  });
}

function setupOnce() {
  // bound before the reduced-motion bail-out: grid mode is a static overlay,
  // not motion, and it should work for everyone
  initGridMode();

  // header wordmark: sail home / back to top
  document.querySelector('[data-home-link]')?.addEventListener('click', (e) => {
    if (location.pathname !== '/') return; // let the router navigate home
    e.preventDefault();
    if (lenis) lenis.scrollTo(0, { duration: 1.2 });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // header nav "/#work" / "/#contact": when already on that page, glide
  // instead of letting the router hard-jump to the hash
  document
    .querySelectorAll<HTMLAnchorElement>('[data-header] a[href*="#"]')
    .forEach((a) => {
      a.addEventListener('click', (e) => {
        if (!lenis) return;
        const url = new URL(a.href);
        if (url.pathname !== location.pathname || !url.hash) return;
        const target = document.querySelector(url.hash);
        if (!target) return;
        e.preventDefault();
        lenis.scrollTo(target as HTMLElement, { duration: 1.1 });
      });
    });

  if (reduceMotion) {
    root.classList.add('reduced-motion');
    let lastY = window.scrollY;
    window.addEventListener(
      'scroll',
      () => {
        onScrollState(window.scrollY, window.scrollY > lastY ? 1 : -1);
        lastY = window.scrollY;
      },
      { passive: true }
    );
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  lenis = new Lenis({ autoRaf: false });
  lenis.on('scroll', ScrollTrigger.update);
  lenis.on(
    'scroll',
    (e: { scroll: number; direction: number; velocity: number }) => {
      onScrollState(e.scroll, e.direction);
      setVelocity(e.velocity);
    }
  );
  gsap.ticker.add((time) => lenis!.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  if (import.meta.env.DEV) {
    // dev-only console handle: headless tabs never fire rAF, so tests
    // need a way to drive/complete timelines manually
    Object.assign(window, { gsap, ScrollTrigger, lenis });
  }

  /* cursor: dot → ring over interactive elements → "View" lens over project
     images. It never welds itself to a target: an earlier revision locked the
     ring onto buttons as their outline, which fought the magnetic pull, and
     any competing owner of x/y left the cursor stranded. The follower's one
     job is to follow. */
  if (finePointer) {
    const cursor = document.querySelector<HTMLElement>('[data-cursor]');
    if (cursor) {
      // position is written to the transform, no easing — it feels welded to
      // the pointer. quickSetter is the zero-lag path (no tween spun up).
      const setX = gsap.quickSetter(cursor, 'x', 'px');
      const setY = gsap.quickSetter(cursor, 'y', 'px');
      // the stretch is the ONLY part that trails — that lag is what reads as
      // inertia, and on the big "View" lens it turns into the compass sweep
      const sxTo = gsap.quickTo(cursor, 'scaleX', { duration: 0.4, ease: 'power3' });
      const rotTo = gsap.quickTo(cursor, 'rotation', { duration: 0.4, ease: 'power3' });

      /* The press writes `scale` (both axes) while the travel stretch writes
         `scaleX`. Left to race, a click-then-move leaves the cursor squashed
         on Y forever — the stretch reasserts scaleX and nothing restores
         scaleY. The press suspends the stretch so there's one owner. */
      let pressed = false;

      /* mousemove ONLY records where the pointer is — it never touches the DOM.
         Writing the transform straight from the event meant one style write
         (and, in the ring/lens states, one backdrop-filter re-raster) per
         event; WebKit under-coalesces mousemove, so that was several repaints
         per frame and the visible Safari stutter. Flushing once per rAF frame
         (the ticker Lenis already runs) pins paint to the display refresh —
         still real-time, ≤1 frame — and matches how Chrome coalesces anyway. */
      let px = -100; // latest pointer position, from the event
      let py = -100;
      let cx = -100; // last applied — for the per-frame travel delta
      let cy = -100;
      let pending = false; // a move waiting to be flushed this frame
      let relax = 0; // frames left to ease the stretch back after a stop
      let primed = false; // first flush seeds cx/cy so there's no startup spike

      window.addEventListener('mousemove', (e) => {
        px = e.clientX;
        py = e.clientY;
        pending = true;
      });

      gsap.ticker.add(() => {
        if (!pending && relax <= 0) return; // fully idle → zero writes
        if (pending) {
          setX(px);
          setY(py);
        }
        if (!primed) {
          cx = px;
          cy = py;
          primed = true;
        }
        const dx = px - cx;
        const dy = py - cy;
        cx = px;
        cy = py;
        pending = false;
        if (pressed) {
          relax = 0;
          return;
        }
        // stretch along the distance covered THIS frame, and point down it —
        // the needle-in-a-compass read the "View" lens gets while panning.
        // (per-frame delta is the same total travel the old per-event
        // movementX/Y summed to, so the feel is unchanged and now consistent
        // across browsers)
        const speed = Math.hypot(dx, dy);
        if (speed > 1) {
          sxTo(1 + Math.min(0.55, speed / 90));
          rotTo((Math.atan2(dy, dx) * 180) / Math.PI);
          relax = 30; // keep ticking ~0.5s so the stretch can ease back to 1
        } else {
          sxTo(1);
          relax--;
        }
      });

      document.addEventListener('mouseover', (e) => {
        const target = e.target as Element;
        const view = target.closest('[data-cursor-view]');
        cursor.classList.toggle('is-view', !!view);
        // the ring is reserved for the primary pill CTAs (.btn — "Get in
        // touch" / "About me"), NOT every link and button. Everywhere else the
        // cursor stays the accent dot; project images get the "View" lens.
        cursor.classList.toggle('is-active', !view && !!target.closest('.btn'));
      });

      // press: the whole cursor dips, whatever state it's in
      window.addEventListener('mousedown', () => {
        pressed = true;
        gsap.to(cursor, { scale: 0.72, duration: 0.2, ease: 'power2.out', overwrite: 'auto' });
      });
      window.addEventListener('mouseup', () => {
        pressed = false;
        gsap.to(cursor, { scale: 1, duration: 0.35, ease: 'power2.out', overwrite: 'auto' });
      });

      // fade out when the pointer leaves the window
      document.documentElement.addEventListener('mouseleave', () =>
        cursor.classList.add('is-gone')
      );
      document.documentElement.addEventListener('mouseenter', () =>
        cursor.classList.remove('is-gone')
      );
    }
  }

  bindMagnetic(document.querySelector('[data-header]') ?? document);
}

/* ------------------------------------------------- per-page motion */

function revealIntro() {
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  const title = document.querySelector<HTMLElement>('[data-width-settle]');

  if (document.querySelector('[data-hero-line]'))
    tl.to('[data-hero-line]', { yPercent: 0, duration: 1.1, stagger: 0.1 });
  if (document.querySelector('[data-hero-fade]'))
    tl.to(
      '[data-hero-fade]',
      { opacity: 1, y: 0, duration: 0.8, stagger: 0.07 },
      '-=0.7'
    );

  /* The width axis is the one thing about this typeface nobody else has, so
     the headline uses it as motion: it lands narrow and expands to fill the
     measure.

     Sequenced deliberately AFTER the lines have risen, not alongside them.
     `font-stretch` is a layout property — each frame reflows display-size
     type — and stacking that on top of the concurrent yPercent tweens
     visibly drops frames. On its own, over an otherwise idle intro, it's
     affordable. This is also why nothing else on the site animates width. */
  if (title)
    tl.fromTo(
      title,
      { fontStretch: '100%' },
      { fontStretch: '122%', duration: 0.85, ease: 'expo.out' },
      '-=0.25'
    );
}

function initPage() {
  tickClock();
  initCopyEmail();
  if (reduceMotion) return;

  // keep Lenis honest about wherever the router scrolled us
  lenis?.scrollTo(window.scrollY, { immediate: true, force: true });

  /* initial states — inline, so GSAP owns them from here on.
     (y:0 clears the CSS translateY(110%) that would otherwise be baked
     in as a stray px offset alongside yPercent) */
  if (document.querySelector('.mask-line'))
    gsap.set('.mask-line', { yPercent: 110, y: 0 });
  if (document.querySelector('.fade-item'))
    gsap.set('.fade-item', { opacity: 0, y: 28 });

  /* intro: preloader curtain (home, once per session) then hero reveal */
  const preloader = document.querySelector('[data-preloader]');
  const introWillPlay = !!preloader && !sessionStorage.getItem('ag-intro');
  if (introWillPlay) {
    lenis?.stop();
    gsap
      .timeline({
        onComplete: () => {
          root.dataset.introDone = '';
          sessionStorage.setItem('ag-intro', '1');
          lenis?.start();
          landOnHash(); // in case we deep-linked to /#section on first visit
        },
      })
      .to('[data-preloader-name]', {
        yPercent: 0,
        duration: 0.6,
        ease: 'expo.out',
        delay: 0.1,
      })
      .to('[data-preloader-name]', {
        yPercent: -110,
        duration: 0.45,
        ease: 'expo.in',
        delay: 0.35,
      })
      // the curtain lifts as three staggered panels rather than one slab
      .to('[data-preloader-col]', {
        yPercent: -100,
        duration: 0.7,
        ease: 'expo.inOut',
        stagger: 0.08,
        onStart: revealIntro,
      });
  } else {
    if (preloader) root.dataset.introDone = '';
    gsap.delayedCall(0.05, revealIntro);
  }

  /* scroll reveals */
  gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
    gsap.to(el, {
      opacity: 1,
      y: 0,
      duration: 0.9,
      ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 88%' },
    });
  });

  /* project cards: cover rises and settles as it enters (no opacity —
     covers stay morph-safe for the page transition) */
  gsap.utils.toArray<HTMLElement>('[data-card-cover]').forEach((el) => {
    const plate = el.querySelector('.plate');
    gsap.fromTo(
      el,
      { y: 64 },
      {
        y: 0,
        duration: 1.2,
        ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 92%' },
      }
    );
    if (plate)
      gsap.fromTo(
        plate,
        { scale: 1.12 },
        {
          scale: 1.001,
          duration: 1.6,
          ease: 'expo.out',
          scrollTrigger: { trigger: el, start: 'top 92%' },
        }
      );
  });

  /* card text drifts up relative to its cover as the pair crosses the
     viewport — cheap depth between the two grid halves.

     Targets the .card-text CONTAINER, never the .fade-item children: those
     already have GSAP tweening their own `y` for the reveal, and two tweens
     on one property fight. The cover is off-limits for a different reason —
     it must stay un-offset for the shared-element morph. */
  gsap.utils.toArray<HTMLElement>('[data-card-text]').forEach((el) => {
    gsap.fromTo(
      el,
      { y: 40 },
      {
        y: -40,
        ease: 'none',
        scrollTrigger: {
          trigger: el.closest('.card') ?? el,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.6,
        },
      }
    );
  });

  buildRail();

  /* footer line */
  if (document.querySelector('[data-footer-line]'))
    gsap.to('[data-footer-line]', {
      yPercent: 0,
      duration: 1,
      ease: 'expo.out',
      scrollTrigger: { trigger: '#contact', start: 'top 80%' },
    });

  /* manifesto: scroll-scrubbed word reveal (about page) */
  document.querySelectorAll<HTMLElement>('[data-scrub]').forEach((el) => {
    const words = (el.textContent ?? '').trim().split(/\s+/);
    el.innerHTML = words.map((w) => `<span class="word">${w}</span>`).join(' ');
    gsap.to(el.querySelectorAll('.word'), {
      '--w': 100,
      stagger: 0.05,
      ease: 'none',
      scrollTrigger: {
        trigger: el,
        start: 'top 78%',
        end: 'bottom 52%',
        scrub: 0.4,
      },
    });
  });

  /* plate hover: gentle zoom + cursor-following parallax (composes with the
     scroll reveal because everything runs through GSAP) */
  if (finePointer) {
    gsap.utils.toArray<HTMLElement>('[data-plate-hover]').forEach((cover) => {
      const plate = cover.querySelector('.plate');
      if (!plate) return;
      const xTo = gsap.quickTo(plate, 'xPercent', { duration: 0.6, ease: 'power3' });
      const yTo = gsap.quickTo(plate, 'yPercent', { duration: 0.6, ease: 'power3' });
      cover.addEventListener('mouseenter', () =>
        gsap.to(plate, { scale: 1.06, duration: 0.8, ease: 'power3.out', overwrite: 'auto' })
      );
      cover.addEventListener('mouseleave', () => {
        gsap.to(plate, { scale: 1.001, duration: 0.8, ease: 'power3.out', overwrite: 'auto' });
        xTo(0);
        yTo(0);
      });
      cover.addEventListener('mousemove', (e) => {
        const r = cover.getBoundingClientRect();
        xTo(((e.clientX - r.left) / r.width - 0.5) * 3);
        yTo(((e.clientY - r.top) / r.height - 0.5) * 3);
      });
    });
  }

  /* hero easter egg: clicking/tapping the title sends a liquid band of accent
     color flowing across the letters — color only, the text never moves. The
     first click floods the whole line first→full-stop and leaves the stop lit
     (the hero's dot rejoins the "Amisha Gupta." dot). No hover state, so
     unlike the magnetic/cursor-follow effects this doesn't need a fine
     pointer — bind it on touch devices too. */
  const rippleTitle = document.querySelector<HTMLElement>('[data-ripple]');
  if (rippleTitle && !rippleTitle.dataset.rippleBound) {
    rippleTitle.dataset.rippleBound = '1';
    const chars: HTMLElement[] = [];
    rippleTitle.querySelectorAll<HTMLElement>('.mask-line').forEach((line) => {
      [...line.childNodes].forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          const frag = document.createDocumentFragment();
          for (const ch of node.textContent ?? '') {
            if (ch.trim() === '') {
              frag.append(ch);
              continue;
            }
            const s = document.createElement('span');
            s.className = 'char';
            s.textContent = ch;
            frag.append(s);
            chars.push(s);
          }
          node.replaceWith(frag);
        } else if (node instanceof HTMLElement) {
          node.classList.add('char');
          chars.push(node);
        }
      });
    });

    const stopChar = rippleTitle.querySelector<HTMLElement>('[data-stop]');
    if (stopLit) stopChar?.classList.add('is-lit');

    let flowing = false;

    rippleTitle.addEventListener('click', () => {
      // one-shot easter egg: a vertical band of accent color sweeps slowly
      // left→right across the whole title block, tinting whatever it's
      // currently over and releasing whatever it's already passed. It does
      // NOT sweep out the far side — it decelerates to a stop ON the full
      // stop, which pops once and stays lit for the session.
      //
      // The crest is a horizontal POSITION, not a character index: a char's
      // tint depends on its x, so letters stacked in the same column across
      // the three lines light together and the band reads as one edge moving
      // over the block (index order zig-zags between lines — "…the" sits far
      // right on line 1 while the next char, "w", starts line 2 at the left).
      // Measured per click so it stays correct after a resize or font swap.
      if (flowing || stopLit) return;
      stopLit = true;
      flowing = true;
      const box = rippleTitle.getBoundingClientRect();
      const xs = chars.map((el) => {
        const r = el.getBoundingClientRect();
        return r.left + r.width / 2 - box.left;
      });
      // the full stop is the block's rightmost point, so ending the sweep on
      // it also means the band has crossed everything else on the way
      const stopX = stopChar ? xs[chars.indexOf(stopChar)] : Math.max(...xs);
      const band = box.width * 0.22; // how wide the glow reads, in px
      const head = { at: -band };
      const trail = chars.filter((el) => el !== stopChar);

      gsap
        .timeline({ onComplete: () => (flowing = false) })
        // the sweep: slow and deliberate, easing out as it arrives
        .to(head, {
          at: stopX,
          duration: 1.9,
          ease: 'power2.out',
          onUpdate: () => {
            chars.forEach((el, i) => {
              const p = Math.max(0, 1 - Math.abs(xs[i] - head.at) / band);
              el.style.setProperty('--p', String(p));
            });
          },
        })
        // everything the wave lit on its way in settles back to ink, while the
        // stop keeps the color the wave delivered
        .to(trail, { '--p': 0, duration: 0.55, ease: 'power2.out' })
        // ...and the stop pops just a little as the color lands on it
        .to(
          stopChar,
          { scale: 1.16, duration: 0.16, ease: 'power2.out', yoyo: true, repeat: 1 },
          '<'
        )
        // lock it lit for the session (is-lit outranks the --p color-mix)
        .add(() => stopChar?.classList.add('is-lit'));
    });
  }

  /* same-page anchors ride Lenis */
  document
    .querySelectorAll<HTMLAnchorElement>('a[href^="#"]:not(.skip-link)')
    .forEach((a) => {
      if (a.dataset.anchorBound) return;
      a.dataset.anchorBound = '1';
      a.addEventListener('click', (e) => {
        const target = document.querySelector(a.getAttribute('href') ?? '');
        if (!target) return;
        e.preventDefault();
        lenis?.scrollTo(target as HTMLElement, { duration: 1.1 });
      });
    });

  bindMagnetic(document);
  ScrollTrigger.refresh();

  // safety net: the astro:after-swap listener already lands router
  // navigations before the transition snapshot is captured; this re-asserts
  // once triggers/positions are fully settled (skipped while the intro is
  // mid-play, which lands on it in its own onComplete instead)
  if (!introWillPlay) landOnHash();
}

setupOnce();
document.addEventListener('astro:before-swap', () => {
  if (!reduceMotion) ScrollTrigger.getAll().forEach((t) => t.kill());
});
document.addEventListener('astro:page-load', initPage);
