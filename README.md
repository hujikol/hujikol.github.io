# hujikol.github.io

Next.js App Router portfolio for **Nicholas Nanda** (IT Business Analyst), built on branch `quiet-kingfisher`.

Features a live two-pass **Three.js** 4x4 Bayer ordered-dither sky background (drifting cumulus clouds, passing birds, a distant contrail plane, and periodic shooting meteors), lightweight **Motion** route transitions, accessible native `<dialog>` gallery lightbox, and a validated static-site contact draft builder.

## Routes

- `/` : Main Dashboard (practice scope, portfolio directory, live sky feed)
- `/projects` : All Projects (filterable, searchable, expandable IT BA case-study slots)
- `/gallery` : Photo Galleries (asymmetric layout with native `<dialog>` lightbox)
- `/contact` : Let's Work Together (direct email copy + validated `mailto:` draft builder)
- `/404` : Custom not-found page (`app/not-found.tsx`, exported as `out/404.html`)

## Replacing Template Slots

- Case-study slots live in [`lib/portfolio-data.ts`](lib/portfolio-data.ts) (`PROJECT_SLOTS`).
- Gallery entries live in [`lib/portfolio-data.ts`](lib/portfolio-data.ts) (`GALLERY_ITEMS`); Frame 01 uses [`public/sky-dither.png`](public/sky-dither.png) and Frames 02 to 06 are labeled placeholder SVGs inside `public/gallery/`.

## Commands

```bash
npm install
npm run dev        # local dev server on http://localhost:3000
npm run typecheck  # TypeScript check
npm test           # Node test runner (filters, contact validation, em-dash check)
npm run build      # static export into out/
```
