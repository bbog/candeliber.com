# candeliber.com

Sursa site-ului [Când e liber?](https://candeliber.com) — a live countdown to Romania's next
public holiday, a work/fun status badge, and the full list of that year's holidays, plus
dedicated per-year pages (`/zile-libere-YYYY/`) for SEO.

No backend — it's a static, multi-page site built with [Vite](https://vitejs.dev).

## Getting started

```bash
npm install       # installs Vite + vite-plugin-pwa (devDependencies only)
npx vite           # dev server
npx vite build     # builds all the HTML entries into dist/
npx vite preview   # serves the dist/ build locally
npm test           # checks the holiday stats and runs tests/
```

`dist/` is a build artifact (gitignored) — it's never hand-edited or committed; source changes go
into the `*.html` / `js/` / `css/` files and get rebuilt.

## How it works

- `js/data.js` holds all content: the current year, the holiday lists keyed by year
  (`hollidays`), and localized strings. Work/fun theming is
  pure CSS (no background photos).
- `js/holiday-stats.js` has the pure date/stat helpers, shared between the Vite build (Node) and
  the browser.
- `js/romania-date.js` has the shared date logic, always in Romanian time (`Europe/Bucharest`),
  whatever the visitor's time zone is.
- `lib/page-content.js` builds the SEO content (title, meta, JSON-LD, stats, table rows) from
  `js/data.js`. `vite-plugins/seo-content.js` adds it to the pages at build time, and
  `vite-plugins/sitemap.js` writes the sitemap.
- `js/main.js` drives the live countdown and page behavior in the browser.

