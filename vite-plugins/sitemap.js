import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Data } from '../js/data.js';
import { buildSitemap } from '../lib/page-content.js';

// Overwrites the copy of public/sitemap.xml already in dist/ once the build has
// written its files. Not closeBundle: that also runs after a failed build, when dist/
// may not exist, and its own error would hide the real one. `staticYear` is the year
// the build is for (see vite.config.js).
export function sitemap({ staticYear }) {
    return {
        name: 'candeliber-sitemap',
        writeBundle() {
            writeFileSync(resolve('dist/sitemap.xml'), buildSitemap(Data, staticYear));
        }
    };
}
