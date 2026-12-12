# Daypress — Printable Calendar Platform & Photo-Calendar Design Studio

A fast, globally accessible, privacy-first printable calendar generator, 300-DPI photo-calendar studio, and graphic calendar editor built with **Astro 5**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **Three.js / React Three Fiber**, **GSAP**, **Fabric.js**, **pdf-lib**, and **ExcelJS**.

Everything runs **100% locally in the browser**—no backend database, no accounts, and zero photo uploads to external servers.

## Key Features

- **Printable Calendar Generators:** Monthly, Yearly (12-on-1), Two-Month Spread, Four-Month Overview, 4-Months/Page, 6-Months/Page, and Next-6-Months layouts with interactive daily notes, `localStorage` persistence, and `lz-string` share URLs.
- **Calendar Design Studio (`/studio/`):** Full Fabric.js browser-based graphic editor supporting personal photo uploads, drag/resize/rotate/crop/pan/frame masks/film filters, custom backgrounds & paper textures, inline typography, decorative vector accents, birthdays/anniversaries, undo/redo, JSON template save/load, IndexedDB autosave, print proof preview, and 300-DPI PDF/PNG exports.
- **12-Month Photo-Calendar Studio (`/photo-calendar/`):** 6 editorial photo themes, bulk 12-photo upload, focal/zoom/filter controls, live print DPI estimator, and multi-page 300-DPI PDF export.
- **22 Editable Starter Templates (`/templates/`):** 22 genuinely editable templates across 14 categories with search, category/style/format filtering, live photo try-on preview, local favorites, and one-click Studio handoff.
- **20 World Languages & 9 Country Holiday Markets:** Supports 20 calendar languages (including Hindi, Japanese, Chinese, Korean, Russian, and RTL Arabic) with Unicode-safe PDF/Excel/Canvas rendering, plus public holidays for US, UK, Canada, Australia, India, Spain, Germany, France, and Portugal.
- **Print & Export Formats:** Vector PDF, 12-sheet Excel (`.xlsx`), `.ics`, and 300-DPI PNG across US Letter, ISO A4, ISO A3, US Legal, Tabloid (`11×17`), Wall Poster (`18×24`), and Large Poster (`27×40`) in Portrait and Landscape.
- **Cinematic 3D Homepage & Scroll Choreography:** Lazy-loaded 5-scene Three.js + GSAP ScrollTrigger + Lenis sequence with automatic low-power / mobile / Save-Data / `prefers-reduced-motion` fallbacks.
- **SEO & Monetization Ready:** 129 statically generated pages, canonical URLs, XML sitemap, `robots.txt`, breadcrumbs, JSON-LD structured data, CDN `_headers`, env-driven GA4/Plausible/Search Console tags, and zero-CLS lazy AdSense slots (strictly disabled on `/studio/` and `/photo-calendar/`).

## Quick Start

```bash
npm install
npm run dev
```

## Scripts

- `npm run dev` — Start local Astro dev server
- `npm run build` — Build static production site to `dist/`
- `npm run preview` — Preview built `dist/` locally
- `npm test` — Run unit, PDF export, 20-language, holiday, template, and built `dist/` QA tests
- `npx tsc --noEmit` — Run TypeScript typechecking

## Environment Variables (All Optional)

Copy `.env.example` to `.env` (or configure in Cloudflare Pages / Netlify / Vercel) to enable production AdSense, analytics, or Search Console verification:

- `PUBLIC_SITE_URL` — Canonical site origin (default: `https://daypress.app`)
- `PUBLIC_ADSENSE_CLIENT`, `PUBLIC_ADSENSE_SLOT_LEADERBOARD`, `PUBLIC_ADSENSE_SLOT_IN_CONTENT`, `PUBLIC_ADSENSE_SLOT_SIDEBAR`, `PUBLIC_ADSENSE_SLOT_MOBILE`
- `PUBLIC_GA4_MEASUREMENT_ID` / `PUBLIC_PLAUSIBLE_DOMAIN`
- `PUBLIC_GSC_VERIFICATION` / `PUBLIC_BING_VERIFICATION`

## Deployment

Deploy as a static site on **Cloudflare Pages**, **Netlify**, or **Vercel**:

- **Build command:** `npm run build`
- **Output directory:** `dist`
- `public/_headers` is automatically copied into `dist/_headers` for 1-year immutable asset caching and security headers.
