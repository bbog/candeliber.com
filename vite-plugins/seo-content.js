import { readFileSync } from 'node:fs';
import { Data } from '../js/data.js';
import { buildPageTokens, renderTemplate } from '../lib/page-content.js';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)));

// The illustrated work/fun background scenes are plain inline SVG kept in partials/,
// injected here so the same markup isn't copy-pasted into every HTML entry. Read on
// every transform (not once at load) so edits show up in the dev server right away.
const readPartial = (name) => readFileSync(new URL(`../partials/${name}`, import.meta.url), 'utf8').trim();

function yearFromPath(path) {
    const match = path.match(/zile-libere-(\d{4})/);
    return match ? Number(match[1]) : null;
}

// Fills in the __TOKEN__ placeholders of each HTML entry at build time. The content
// itself comes from lib/page-content.js.
export function seoContent() {
    return {
        name: 'candeliber-seo-content',
        transformIndexHtml: {
            order: 'pre',
            handler(html, ctx) {
                const tokens = buildPageTokens(Data, {
                    pageYear: yearFromPath(ctx.path),
                    currentYear: Data.currentYear
                });
                if (!tokens) {
                    throw new Error(`No holiday data in js/data.js for ${ctx.path}`);
                }

                return renderTemplate(html, {
                    ...tokens,
                    SCENE_WORK: readPartial('scene-work.html'),
                    SCENE_FUN: readPartial('scene-fun.html'),
                    VERSION: pkg.version
                });
            }
        }
    };
}
