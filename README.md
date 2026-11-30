# candeliber.com

Sursa site-ului [Când e liber?](https://candeliber.com) — a live countdown to Romania's next
public holiday, a work/fun status badge, and the full list of that year's holidays, plus
dedicated per-year pages (`/zile-libere-YYYY/`) for SEO.

The pages are built with [Vite](https://vitejs.dev). A small Node server with no npm packages fills
in what depends on the date (today, tomorrow and the next 7 days), always in Romanian time. The same
build also creates a static version, which is the fallback.

## Getting started

```bash
npm install       # installs Vite + vite-plugin-pwa (devDependencies only)
npx vite           # dev server
npx vite build     # builds dist/ (public files) and dist-server/ (the Node server)
npx vite preview   # serves the build locally, with the server's pages
npm start          # runs only the built server, without the CSS/JS files
npm run release    # tests, builds and packs both folders into release/*.tar.gz for a deploy
npm test           # checks the holiday stats and runs tests/
```

`dist/` and `dist-server/` are build artifacts (gitignored) — they're never hand-edited or committed; source changes go
into the `*.html` / `js/` / `css/` files and get rebuilt.

## How it works

- `js/data.js` holds all content: the current year, the holiday lists keyed by year
  (`hollidays`), and localized strings. Work/fun theming is
  pure CSS (no background photos).
- `js/holiday-stats.js` has the pure date/stat helpers, shared between the Vite build (Node) and
  the browser.
- `js/romania-date.js` has the shared date logic, always in Romanian time (`Europe/Bucharest`),
  whatever the visitor's time zone is.
- `js/day-content.js` has the text that depends on the day, shared by the server and the browser.
- `server/` is the Node server. Always deploy `dist/` and `dist-server/` from the same build.
- `deploy/` has the systemd files and `candeliber-deploy`, the script that installs a release on the
  server, checks it and switches back if it doesn't work.
- `lib/page-content.js` builds the SEO content (title, meta, JSON-LD, stats, table rows) from
  `js/data.js`. `vite-plugins/seo-content.js` uses it to build the static pages and saves the
  server's templates. `vite-plugins/sitemap.js` writes the static sitemap.
- `js/main.js` drives the live countdown and page behavior in the browser.

