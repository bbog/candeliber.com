import assert from 'node:assert/strict';
import { createServer, request } from 'node:http';
import { after, before, beforeEach, test } from 'node:test';
import { getYears } from '../js/holiday-stats.js';
import { renderTemplate } from '../lib/page-content.js';
import { createApp } from '../server/app.js';
import { loadTemplates } from '../server/templates.js';
import { fixedData as Data } from './fixed-data.mjs';

// The source pages work as templates once the parts the build adds are filled in.
const layout = { SCENE_WORK: '', SCENE_FUN: '', VERSION: '1.0.0', PRE_PAINT: '' };
const source = loadTemplates(Data, new URL('../', import.meta.url));
const templates = {
    home: renderTemplate(source.home, layout),
    notFound: renderTemplate(source.notFound, layout),
    years: Object.fromEntries(Object.entries(source.years).map(([year, html]) => [year, renderTemplate(html, layout)]))
};

let now;
let errors;
let server;

before(async () => {
    server = createServer(createApp({
        data: Data,
        templates,
        getNow: () => new Date(now),
        logError: (error) => errors.push(error)
    }));
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
});
after(() => server.close());
beforeEach(() => {
    now = '2026-11-29T12:00:00+02:00';
    errors = [];
});

// node:http instead of fetch, because fetch cleans up paths like /../ before sending them.
function send(path, { method = 'GET', headers = {} } = {}) {
    return new Promise((resolve, reject) => {
        const req = request({ host: '127.0.0.1', port: server.address().port, path, method, headers, agent: false }, (res) => {
            const chunks = [];
            res.on('data', (chunk) => chunks.push(chunk));
            res.on('end', () => {
                const body = Buffer.concat(chunks);
                resolve({ status: res.statusCode, headers: res.headers, length: body.length, body: body.toString() });
            });
        });
        req.on('error', reject);
        req.end();
    });
}

test('home answers for today and tomorrow without JavaScript', async () => {
    const { status, headers, body, length } = await send('/');
    assert.equal(status, 200);
    assert.equal(headers['content-type'], 'text/html; charset=utf-8');
    assert.equal(Number(headers['content-length']), length);
    assert.match(body, /<body data-state="fun">/);
    assert.match(body, /id="day_answer" data-date="2026-11-29"/);
    assert.match(body, /<strong>Azi<\/strong>, duminică 29 noiembrie: <strong>liber<\/strong> \(weekend\)/);
    assert.match(body, /<strong>Mâine<\/strong>, luni 30 noiembrie: <strong>liber<\/strong> – Sfântul Andrei/);
    assert.match(body, /<strong id="holliday_date">30 Noiembrie<\/strong>/);
    assert.match(body, /id="countdown_days">0</);
    assert.match(body, /<title>Azi sau mâine e liber\? Următoarea zi liberă \| Când e liber\?<\/title>/);
    assert.match(body, /name="description" content="Mâine, luni 30 noiembrie, e liber: Sfântul Andrei\. /);
    assert.match(body, /--current" data-date="2026-11-30".*<span class="tag">Urmează<\/span>/);
    assert.match(body, /<link rel="canonical" href="https:\/\/candeliber\.com\/">/);
    assert.doesNotMatch(body, /__[A-Z0-9_]+__/);
    assert.equal(body.match(/<h1/g).length, 1);
});

test('home uses the general description when tomorrow is not a holiday', async () => {
    now = '2026-12-02T12:00:00+02:00';
    const { body } = await send('/');
    assert.match(body, /<body data-state="work">/);
    assert.match(body, /name="description" content="Azi e liber\? Mâine e liber\? /);
    assert.match(body, /id="countdown_days">22</);
});

test('pages change at Romanian midnight and are cached only until then', async () => {
    const cases = [
        ['2026-11-29T23:59:00+02:00', '2026-11-29', 60],
        ['2026-11-29T23:59:59.500+02:00', '2026-11-29', 0],
        ['2026-11-30T00:00:00+02:00', '2026-11-30', 24 * 3600],
        ['2026-11-30T00:01:00+02:00', '2026-11-30', 24 * 3600 - 60],
        ['2027-03-28T00:00:00+02:00', '2027-03-28', 23 * 3600],
        ['2027-03-28T23:59:00+03:00', '2027-03-28', 60],
        ['2027-10-31T00:00:00+03:00', '2027-10-31', 25 * 3600],
        ['2027-10-31T23:59:00+02:00', '2027-10-31', 60]
    ];
    for (const [time, date, maxAge] of cases) {
        now = time;
        const home = await send('/');
        assert.match(home.body, new RegExp(`id="day_answer" data-date="${date}"`), time);
        for (const { headers } of [home, await send('/zile-libere-2027/'), await send('/sitemap.xml')]) {
            assert.equal(headers['cache-control'], `public, max-age=${maxAge}`, time);
        }
    }
});

test('on 1 January everything moves to the new year by itself', async () => {
    now = '2026-12-31T23:59:59+02:00';
    assert.match((await send('/')).body, /Lista completă a zilelor libere din 2026/);
    assert.doesNotMatch((await send('/zile-libere-2026/')).body, /au fost/);
    assert.doesNotMatch((await send('/sitemap.xml')).body, /2027-01-01/);

    now = '2027-01-01T00:00:00+02:00';
    const home = (await send('/')).body;
    assert.match(home, /Lista completă a zilelor libere din 2027/);
    assert.match(home, /<strong>Azi<\/strong>, vineri 1 ianuarie: <strong>liber<\/strong> – Anul Nou/);
    assert.match(home, /data-date="2027-01-06"/);
    assert.match((await send('/zile-libere-2026/')).body, /au fost/);
    const sitemap = (await send('/sitemap.xml')).body;
    const getLastmod = (path) => sitemap.split(`<loc>https://candeliber.com${path}</loc>`)[1].match(/<lastmod>(.*?)</)[1];
    assert.equal(getLastmod('/'), '2027-01-01');
    assert.equal(getLastmod('/zile-libere-2026/'), '2027-01-01');
    assert.equal(getLastmod('/zile-libere-2027/'), Data.contentUpdated);
});

test('every year page and the sitemap work, with or without a query string', async () => {
    for (const year of getYears(Data)) {
        for (const query of ['', '?fbclid=1', '?utm_source=a?b']) {
            const { status, body } = await send(`/zile-libere-${year}/${query}`);
            assert.equal(status, 200);
            assert.match(body, new RegExp(`<link rel="canonical" href="https://candeliber.com/zile-libere-${year}/">`));
            assert.doesNotMatch(body, /__[A-Z0-9_]+__/);
        }
    }
    const { status, headers, body } = await send('/sitemap.xml');
    assert.equal(status, 200);
    assert.equal(headers['content-type'], 'application/xml; charset=utf-8');
    assert.equal(body.match(/<loc>/g).length, getYears(Data).length + 1);
});

test('anything else is a real 404 with noindex', async () => {
    const paths = [
        '/zile-libere-2031/', '/zile-libere-2024/', '/zile-libere-2027', '/zile-libere-2027/index.html',
        '/zile-libere-constructor/', '/__proto__', '/index.html', '/nu-exista', '//', '/../package.json',
        '/%2e%2e/package.json', '/server/app.js', '/zile-libere-2027/../../package.json', '/%', '*'
    ];
    for (const path of paths) {
        const { status, headers, body } = await send(path);
        assert.equal(status, 404, path);
        assert.equal(headers['cache-control'], 'no-cache');
        assert.equal(headers['content-type'], 'text/html; charset=utf-8');
        assert.match(body, /Pagina nu a fost găsită/);
        assert.match(body, /<meta name="robots" content="noindex">/);
        assert.doesNotMatch(body, /__[A-Z0-9_]+__/);
    }
});

test('HEAD sends the same headers as GET, without a body', async () => {
    for (const path of ['/', '/zile-libere-2027/', '/sitemap.xml', '/nu-exista']) {
        const get = await send(path);
        const head = await send(path, { method: 'HEAD' });
        assert.equal(head.status, get.status);
        assert.equal(head.length, 0);
        for (const name of ['content-type', 'content-length', 'cache-control', 'etag']) {
            assert.equal(head.headers[name], get.headers[name], `${path} ${name}`);
        }
    }
});

test('other methods are refused', async () => {
    for (const method of ['POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH']) {
        const { status, headers } = await send('/', { method });
        assert.equal(status, 405, method);
        assert.equal(headers.allow, 'GET, HEAD');
    }
});

test('an unchanged page gets a 304, and a new day gets a new page', async () => {
    const { headers: { etag } } = await send('/');
    const strong = etag.replace('W/', '');
    for (const value of [etag, strong, `"other", ${etag}`, '*']) {
        const { status, headers, length } = await send('/', { headers: { 'If-None-Match': value } });
        assert.equal(status, 304, value);
        assert.equal(length, 0);
        assert.equal(headers.etag, etag);
        assert.equal(headers['cache-control'], 'public, max-age=43200');
    }
    assert.equal((await send('/', { headers: { 'If-None-Match': '"other"' } })).status, 200);

    now = '2026-11-30T00:00:00+02:00';
    const next = await send('/', { headers: { 'If-None-Match': etag } });
    assert.equal(next.status, 200);
    assert.notEqual(next.headers.etag, etag);
});

test('everyone gets the same page', async () => {
    const normal = await send('/');
    const bot = await send('/', { headers: { 'User-Agent': 'Googlebot', Cookie: 'a=b', 'Accept-Language': 'de', 'X-Forwarded-For': '1.2.3.4' } });
    assert.equal(bot.body, normal.body);
});

test('without data for this year, home is a 503 and the year pages still work', async () => {
    now = '2029-01-01T12:00:00+02:00';
    const { status, headers } = await send('/');
    assert.equal(status, 503);
    assert.equal(headers['retry-after'], '3600');
    assert.equal(headers['cache-control'], 'no-store');
    assert.equal(errors.length, 1);
    assert.equal((await send('/zile-libere-2028/')).status, 200);
});

test('without a next holiday, home hides the headline and countdown', async () => {
    now = '2028-12-27T12:00:00+02:00';
    const { status, body } = await send('/');
    assert.equal(status, 200);
    assert.match(body, /id="headline" hidden>/);
    assert.match(body, /id="countdown" hidden>/);
});

test('an unexpected error is a 500 and shows no details', async () => {
    now = 'not a date';
    const { status, headers, body } = await send('/');
    assert.equal(status, 500);
    assert.equal(headers['cache-control'], 'no-store');
    assert.equal(body, 'Internal Server Error\n');
    assert.equal(errors.length, 1);

    now = '2026-11-29T12:00:00+02:00';
    assert.equal((await send('/')).status, 200);
});
