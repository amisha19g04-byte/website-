/**
 * PLACEHOLDER PROJECTS — the whole site is generated from this file.
 *
 * To plug in real work:
 *   1. Replace each project's copy (title/industry/brief/sections).
 *   2. Set `cover` (and `images` inside plate sections) to real image paths
 *      in /public — when `cover` is set, the generated SVG plate is replaced
 *      automatically everywhere (card, project hero, next-project footer).
 *   3. Delete or add section blocks freely — the template renders whatever
 *      is present, in order.
 */

export type Section =
  | { kind: 'text'; heading: string; body: string }
  | { kind: 'columns'; columns: { heading: string; body: string }[] }
  | { kind: 'stats'; stats: { value: string; label: string }[] }
  | { kind: 'plates'; variants: number[]; images?: string[]; caption?: string }
  | { kind: 'quote'; line: string; attribution: string };

export interface Project {
  slug: string;
  title: string;
  industry: string;
  year: string;
  brief: string; // one line on the home card
  client: string;
  role: string[];
  timeline: string;
  color: string; // plate background — used by generated covers
  variant: number; // generated cover composition (0–3)
  cover?: string; // optional real image path — overrides the generated plate
  sections: Section[];
}

export const projects: Project[] = [
  {
    slug: 'aurora',
    title: 'Aurora',
    industry: 'Fashion retail',
    year: '2025',
    brief: 'A storefront rebuilt around the lookbook — editorial pace, retail conversion.',
    client: 'Aurora Atelier',
    role: ['Art direction', 'UI design', 'Front-end build'],
    timeline: '10 weeks',
    color: '#e63312',
    variant: 0,
    sections: [
      {
        kind: 'text',
        heading: 'Overview',
        body: 'Aurora sells small-batch womenswear, but its old storefront treated every garment like a SKU in a warehouse. We rebuilt the experience around the lookbook: full-bleed imagery, generous whitespace, and a checkout that never breaks the spell. The brief was simple — make buying feel like browsing a printed catalogue.',
      },
      {
        kind: 'columns',
        columns: [
          {
            heading: 'Challenge',
            body: 'Editorial layouts usually murder conversion metrics. Aurora needed the mood of a fashion magazine without losing the add-to-cart clarity of a conventional shop.',
          },
          {
            heading: 'Approach',
            body: 'We designed a strict two-track grid — story track and commerce track — that interleave as you scroll. Product data stays one gesture away from every image, so the page reads as editorial but acts as retail.',
          },
        ],
      },
      { kind: 'plates', variants: [4, 5] },
      {
        kind: 'stats',
        stats: [
          { value: '+38%', label: 'Conversion rate' },
          { value: '−41%', label: 'Bounce on product pages' },
          { value: '0.9s', label: 'Largest Contentful Paint' },
        ],
      },
      {
        kind: 'quote',
        line: 'It finally looks the way the clothes feel.',
        attribution: 'Founder, Aurora Atelier',
      },
    ],
  },
  {
    slug: 'meridian',
    title: 'Meridian',
    industry: 'Publishing',
    year: '2025',
    brief: 'A long-form journal where typography does the art direction.',
    client: 'Meridian Review',
    role: ['Design system', 'Typography', 'Astro build'],
    timeline: '8 weeks',
    color: '#1f3ba6',
    variant: 1,
    sections: [
      {
        kind: 'text',
        heading: 'Overview',
        body: 'Meridian Review publishes 6,000-word essays in a feed-scroll world. The redesign bet everything on reading comfort: a fluid type scale tuned per viewport, generous measure, and zero interface between reader and text. No hero images, no cards — the headline is the artwork.',
      },
      {
        kind: 'columns',
        columns: [
          {
            heading: 'Challenge',
            body: 'Long essays need pacing. A wall of perfect body text is still a wall — readers stall a third of the way in and never come back.',
          },
          {
            heading: 'Approach',
            body: 'We built a rhythm system: pull-quotes, drop figures, and margin notes are authored as plain markdown but land on a strict baseline grid, giving editors cinematic pacing with zero layout work.',
          },
        ],
      },
      { kind: 'plates', variants: [6, 7] },
      {
        kind: 'stats',
        stats: [
          { value: '11 min', label: 'Median read time, up from 4' },
          { value: '+62%', label: 'Completed reads' },
          { value: '100', label: 'Lighthouse accessibility' },
        ],
      },
      {
        kind: 'quote',
        line: 'The site disappeared. Only the writing is left.',
        attribution: 'Editor-in-chief, Meridian Review',
      },
    ],
  },
  {
    slug: 'pulse',
    title: 'Pulse',
    industry: 'Fintech SaaS',
    year: '2024',
    brief: 'A trading analytics dashboard that stays calm at 400 updates a second.',
    client: 'Pulse Analytics',
    role: ['Product design', 'Data visualization', 'Design engineering'],
    timeline: '14 weeks',
    color: '#0f6b4f',
    variant: 2,
    sections: [
      {
        kind: 'text',
        heading: 'Overview',
        body: 'Pulse gives derivatives desks a live view of exposure across venues. The existing tool was a wall of blinking numbers; traders had built spreadsheets on top of it just to think. We redesigned the entire surface around one question — what changed, and does it matter?',
      },
      {
        kind: 'columns',
        columns: [
          {
            heading: 'Challenge',
            body: 'Live data wants attention; decisions need calm. Every element on screen was animating, so nothing was signal.',
          },
          {
            heading: 'Approach',
            body: 'We introduced a severity ladder: routine flux renders as still, quiet type; only threshold breaches earn motion and color. Charts share one visual grammar, so a glance carries across every widget.',
          },
        ],
      },
      { kind: 'plates', variants: [8, 9] },
      {
        kind: 'stats',
        stats: [
          { value: '−54%', label: 'Time to spot a breach' },
          { value: '400/s', label: 'Updates rendered without jank' },
          { value: '9 → 2', label: 'Support tickets per week' },
        ],
      },
    ],
  },
  {
    slug: 'kindred',
    title: 'Kindred',
    industry: 'Hospitality',
    year: '2024',
    brief: 'Identity and web for a slow-coffee roastery — warm, precise, unhurried.',
    client: 'Kindred Roasters',
    role: ['Brand identity', 'Packaging system', 'Web design & build'],
    timeline: '6 weeks',
    color: '#8a6a1f',
    variant: 3,
    sections: [
      {
        kind: 'text',
        heading: 'Overview',
        body: 'Kindred roasts twice a week and sells out by Saturday. The brand needed to feel like the shop does — unhurried, exact, a little austere. We drew a wordmark from their hand-stamped labels, then built a one-page site that treats each roast like a small publication: origin, process, cupping notes, gone.',
      },
      {
        kind: 'columns',
        columns: [
          {
            heading: 'Challenge',
            body: 'Scarcity was the business model, but the old site made sold-out feel like failure — dead buttons and apologetic copy.',
          },
          {
            heading: 'Approach',
            body: 'We made the archive the hero. Past roasts remain as a growing index of beautiful record pages, so an empty shop still reads as a full body of work.',
          },
        ],
      },
      { kind: 'plates', variants: [10, 11] },
      {
        kind: 'quote',
        line: 'People screenshot our sold-out page. That never happened before.',
        attribution: 'Co-owner, Kindred Roasters',
      },
    ],
  },
];

export const getProject = (slug: string) =>
  projects.find((p) => p.slug === slug);

export const nextProject = (slug: string) => {
  const i = projects.findIndex((p) => p.slug === slug);
  return projects[(i + 1) % projects.length];
};
