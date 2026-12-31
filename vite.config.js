import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { Data } from './js/data.js';
import { getYears } from './js/holiday-stats.js';
import { getStaticYear } from './lib/page-content.js';
import { seoContent } from './vite-plugins/seo-content.js';
import { sitemap } from './vite-plugins/sitemap.js';

const root = fileURLToPath(new URL('.', import.meta.url));

// The static pages and sitemap are for the Romanian year when the build runs. Read once,
// so they all agree even if a build spans midnight on 31 December. Fails if this year or
// the next has no data.
const staticYear = getStaticYear(Data, new Date());

// One entry per year in js/data.js. The build fails if a year's page is missing.
const yearPages = Object.fromEntries(
  getYears(Data).map((year) => [`zileLibere${year}`, resolve(root, `zile-libere-${year}/index.html`)])
);

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(root, 'index.html'),
        ...yearPages,
        notFound: resolve(root, '404.html')
      }
    }
  },
  plugins: [
    seoContent({ staticYear }),
    sitemap({ staticYear }),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: '.',
      filename: 'sw.js',
      injectRegister: false,
      manifest: false,
      // The temporary sw.js has no precache list. Remove this line when offline
      // support comes back.
      injectManifest: { injectionPoint: undefined }
    })
  ]
});
