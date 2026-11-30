// The request handler. It serves only the pages listed in `routes`, from memory: the
// URL is only ever compared with that list, never turned into a file path. nginx
// handles everything else (assets, redirects, TLS, compression).
import { createHash } from 'node:crypto';
import { getYears } from '../js/holiday-stats.js';
import { getIsoYear, getNextMidnight, getToday } from '../js/romania-date.js';
import {
    buildLivePageTokens, buildNotFoundTokens, buildSitemap, getYearPath, renderTemplate
} from '../lib/page-content.js';

const HTML = 'text/html; charset=utf-8';
const XML = 'application/xml; charset=utf-8';
const TEXT = 'text/plain; charset=utf-8';

function createPage(type, text) {
    const body = Buffer.from(text);
    // Weak, because nginx compresses the body without changing what it means.
    const etag = `W/"${createHash('sha256').update(body).digest('base64url').slice(0, 22)}"`;
    return { type, body, etag };
}

function matchesEtag(header, etag) {
    const withoutWeak = (value) => value.trim().replace(/^W\//, '');
    return header !== undefined &&
        (header.trim() === '*' || header.split(',').some((value) => withoutWeak(value) === withoutWeak(etag)));
}

// `templates` comes from loadTemplates. `getNow` is replaced in tests.
export function createApp({ data, templates, getNow = () => new Date(), logError = console.error }) {
    const buildHtml = (template, pageYear) => (today) => {
        const tokens = buildLivePageTokens(data, { pageYear, today });
        return tokens && createPage(HTML, renderTemplate(template, tokens));
    };
    const routes = new Map([
        ['/', buildHtml(templates.home, null)],
        ['/sitemap.xml', (today) => createPage(XML, buildSitemap(data, getIsoYear(today)))],
        ...getYears(data).map((year) => [getYearPath(year), buildHtml(templates.years[year], year)])
    ]);
    const notFound = createPage(HTML, renderTemplate(templates.notFound, buildNotFoundTokens(data)));

    // Pages change only when the Romanian date does, so each one is built once a day.
    let cacheDay = null;
    let cache = new Map();
    function getPage(path, today) {
        if (today !== cacheDay) {
            cacheDay = today;
            cache = new Map();
        }
        if (!cache.has(path)) {
            cache.set(path, routes.get(path)(today));
        }
        return cache.get(path);
    }

    function send(req, res, status, { type, body }, headers) {
        res.writeHead(status, { 'Content-Type': type, 'Content-Length': body.length, ...headers });
        res.end(req.method === 'HEAD' ? undefined : body);
    }

    function sendError(req, res, status, message, headers = {}) {
        send(req, res, status, { type: TEXT, body: Buffer.from(`${message}\n`) }, { 'Cache-Control': 'no-store', ...headers });
    }

    function handle(req, res) {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
            sendError(req, res, 405, 'Method Not Allowed', { Allow: 'GET, HEAD' });
            return;
        }

        const path = req.url.split('?', 1)[0];
        if (!routes.has(path)) {
            send(req, res, 404, notFound, { 'Cache-Control': 'no-cache' });
            return;
        }

        // One clock reading for both the content and how long it may be cached.
        const now = getNow();
        const page = getPage(path, getToday(now));
        if (!page) {
            logError(`No holiday data for ${getToday(now)}, so ${path} can't be shown`);
            sendError(req, res, 503, 'Service Unavailable', { 'Retry-After': '3600' });
            return;
        }

        // Rounded down, so a cached page never outlives its day.
        const maxAge = Math.floor((getNextMidnight(now) - now) / 1000);
        const headers = { 'Cache-Control': `public, max-age=${maxAge}`, ETag: page.etag };
        if (matchesEtag(req.headers['if-none-match'], page.etag)) {
            res.writeHead(304, headers);
            res.end();
            return;
        }
        send(req, res, 200, page, headers);
    }

    return (req, res) => {
        try {
            handle(req, res);
        } catch (error) {
            logError(error);
            if (res.headersSent) {
                res.destroy();
            } else {
                sendError(req, res, 500, 'Internal Server Error');
            }
        }
    };
}
