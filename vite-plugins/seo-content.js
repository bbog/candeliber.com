import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Data } from '../js/data.js';
import { getToday } from '../js/romania-date.js';
import { buildLivePageTokens, buildPageTokens, renderTemplate } from '../lib/page-content.js';
import { createApp } from '../server/app.js';
import { loadTemplates } from '../server/templates.js';

const root = new URL('../', import.meta.url);
const serverDir = new URL('dist-server/', root);
const templatesDir = new URL('templates/', serverDir);
const pkg = JSON.parse(readFileSync(new URL('package.json', root)));

// The illustrated work/fun background scenes are plain inline SVG kept in partials/,
// injected here so the same markup isn't copy-pasted into every HTML entry. Read on
// every transform (not once at load) so edits show up in the dev server right away.
const readPartial = (name) => readFileSync(new URL(`partials/${name}`, root), 'utf8').trim();

function yearFromPath(path) {
    const match = path.match(/zile-libere-(\d{4})/);
    return match ? Number(match[1]) : null;
}

function requireTokens(tokens, path) {
    if (!tokens) {
        throw new Error(`No holiday data in js/data.js for ${path}`);
    }
    return tokens;
}

// The static page: no "today", so the pre-paint script picks home's theme. Home shows
// `staticYear`, the year the build is for (see vite.config.js).
function renderStatic(template, path, staticYear) {
    const tokens = requireTokens(buildPageTokens(Data, {
        pageYear: yearFromPath(path),
        currentYear: staticYear
    }), path);
    return renderTemplate(template, { ...tokens, PRE_PAINT: renderTemplate(readPartial('pre-paint.html'), tokens) });
}

// What the server would send now. Used by the dev server.
function renderLive(template, path) {
    const tokens = buildLivePageTokens(Data, { pageYear: yearFromPath(path), today: getToday(new Date()) });
    return renderTemplate(template, { ...requireTokens(tokens, path), PRE_PAINT: '' });
}

// Everything the server needs, in one folder with no node_modules. It isn't inside
// dist/, which is public.
function writeServerBuild(templates) {
    rmSync(serverDir, { recursive: true, force: true });
    for (const folder of ['js', 'lib', 'server']) {
        cpSync(new URL(`${folder}/`, root), new URL(`${folder}/`, serverDir), {
            recursive: true,
            filter: (source) => !source.endsWith('.DS_Store')
        });
    }
    writeFileSync(new URL('package.json', serverDir), '{ "private": true, "type": "module" }\n');
    for (const [path, template] of templates) {
        const file = fileURLToPath(new URL(path.replace(/^\//, ''), templatesDir));
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, template);
    }
}

// The paths nginx passes to the server. Years without data are included, so they get
// the server's 404 page.
const isServerPath = (path) => path === '/' || path === '/sitemap.xml' || /^\/zile-libere-\d{4}\/$/.test(path);

// Fills in the HTML entries' __TOKEN__ placeholders. The content comes from
// lib/page-content.js. It runs in two steps:
// 1. Before Vite processes the HTML, it adds what never depends on the date.
// 2. After Vite adds the final CSS/JS URLs, it keeps the page as the server's template
//    and fills in the rest for the static page. Both therefore load the same files, as
//    long as dist/ and dist-server/ are deployed from the same build.
export function seoContent({ staticYear }) {
    const templates = new Map();
    return [
        {
            name: 'candeliber-layout',
            transformIndexHtml: {
                order: 'pre',
                handler: (html) => renderTemplate(html, {
                    SCENE_WORK: readPartial('scene-work.html'),
                    SCENE_FUN: readPartial('scene-fun.html'),
                    VERSION: pkg.version
                })
            }
        },
        {
            name: 'candeliber-seo-content',
            transformIndexHtml: {
                order: 'post',
                handler(html, ctx) {
                    if (ctx.server) {
                        return renderLive(html, ctx.path);
                    }
                    templates.set(ctx.path, renderTemplate(html, { PRE_PAINT: '' }));
                    return renderStatic(html, ctx.path, staticYear);
                }
            },
            writeBundle() {
                writeServerBuild(templates);
            },
            // `vite preview` works like the live site: the server's pages, plus dist/ for
            // the rest. The static fallback for home is at /index.html.
            configurePreviewServer(server) {
                const app = createApp({ data: Data, templates: loadTemplates(Data, templatesDir) });
                server.middlewares.use((req, res, next) => {
                    if (isServerPath(req.url.split('?', 1)[0])) {
                        app(req, res);
                    } else {
                        next();
                    }
                });
            }
        }
    ];
}
