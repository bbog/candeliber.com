import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { Data } from './js/data.js';
import { getYears } from './js/holiday-stats.js';
import { getPagePaths } from './lib/page-content.js';
import { seoContent } from './vite-plugins/seo-content.js';
import { sitemap } from './vite-plugins/sitemap.js';

const root = fileURLToPath(new URL('.', import.meta.url));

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
    seoContent(),
    // Every page is self-canonical (see lib/page-content.js), so all of them
    // are listed.
    sitemap(getPagePaths(Data)),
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
