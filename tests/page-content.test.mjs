import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Data } from '../js/data.js';
import { getYears } from '../js/holiday-stats.js';
import { buildLivePageTokens, buildPageTokens, getPagePaths, getStaticYear, renderTemplate } from '../lib/page-content.js';
import { fixedData } from './fixed-data.mjs';

const years = getYears(Data);
const readTemplate = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const layout = { SCENE_WORK: '', SCENE_FUN: '', VERSION: '1.0.0', PRE_PAINT: '' };

test('every template is filled in completely', () => {
    const pages = [['index.html', null], ['404.html', null], ...years.map((year) => [`zile-libere-${year}/index.html`, year])];
    for (const [path, pageYear] of pages) {
        const tokens = buildPageTokens(Data, { pageYear, currentYear: 2026 });
        const html = renderTemplate(readTemplate(path), { ...tokens, ...layout });
        assert.doesNotMatch(html, /__[A-Z0-9_]+__/, path);
    }
});

test('year pages are self-canonical and link to every other year', () => {
    for (const year of years) {
        const tokens = buildPageTokens(Data, { pageYear: year, currentYear: 2026 });
        assert.equal(tokens.CANONICAL_URL, `https://candeliber.com/zile-libere-${year}/`);
        assert.equal(tokens.OG_URL, tokens.CANONICAL_URL);
        for (const other of years) {
            assert.equal(tokens.YEAR_LINKS.includes(`/zile-libere-${other}/`), other !== year);
        }
        assert.equal(JSON.parse(tokens.JSON_LD)['@graph'][1].itemListElement.length, Data.hollidays[year].length);
    }
});

test('home follows the year it is given', () => {
    const tokens = buildPageTokens(Data, { pageYear: null, currentYear: 2027 });
    assert.equal(tokens.CANONICAL_URL, 'https://candeliber.com/');
    assert.match(tokens.TITLE, /2027/);
    assert.match(tokens.TABLE_ROWS, /data-date="2027-01-06"/);
    assert.match(tokens.TABLE_ROWS, /Anul Nou 2028/);
    assert.doesNotMatch(tokens.TABLE_ROWS, /data-date="2026-/);
    assert.ok(JSON.parse(tokens.HOLLIDAY_DATES).includes('2028-12-26'));
    for (const year of years) {
        assert.ok(tokens.YEAR_LINKS.includes(`/zile-libere-${year}/`));
    }

    const pastYear = buildPageTokens(Data, { pageYear: 2026, currentYear: 2027 });
    assert.match(pastYear.DESCRIPTION, /au fost/);
});

test('without JavaScript, only the static home hides its empty headline and countdown', () => {
    const noJsStyle = '<noscript><style>#headline,#countdown{display:none}</style></noscript>';
    const staticHome = buildPageTokens(Data, { pageYear: null, currentYear: 2026 });
    assert.equal(staticHome.NEXT_DATE, '');
    assert.equal(staticHome.NO_JS_STYLE, noJsStyle);

    const liveHome = buildLivePageTokens(Data, { pageYear: null, today: `2026-03-02` });
    assert.notEqual(liveHome.NEXT_DATE, '');
    assert.equal(liveHome.NO_JS_STYLE, '');

    const yearPage = buildPageTokens(Data, { pageYear: 2026, currentYear: 2026 });
    assert.equal(yearPage.NO_JS_STYLE, undefined);
});

test('the static pages are for the Romanian year when the build runs', () => {
    // Midnight in Romania is 22:00 UTC in winter.
    assert.equal(getStaticYear(fixedData, new Date('2026-12-31T21:59:59Z')), 2026);
    assert.equal(getStaticYear(fixedData, new Date('2026-12-31T22:00:00Z')), 2027);
    assert.equal(getStaticYear(fixedData, new Date('2027-06-01T12:00:00Z')), 2027);
});

test('the build fails when this year or the next has no data', () => {
    // The fixed data ends in 2028.
    assert.throws(() => getStaticYear(fixedData, new Date('2027-12-31T22:00:00Z')), /No holiday data for 2029:/);
    assert.throws(() => getStaticYear(fixedData, new Date('2030-06-01T12:00:00Z')), /No holiday data for 2030 and 2031:/);
});

test('an unknown year has no content', () => {
    assert.equal(buildPageTokens(Data, { pageYear: 2031, currentYear: 2026 }), null);
    assert.equal(buildPageTokens(Data, { pageYear: null, currentYear: 2031 }), null);
});

test('the sitemap lists home and every year', () => {
    assert.deepEqual(getPagePaths(Data), ['/', ...years.map((year) => `/zile-libere-${year}/`)]);
});

test('values are inserted as they are and unknown placeholders are kept', () => {
    assert.equal(renderTemplate('__A__ __OG_A__ __B__', { A: '$& __B__', OG_A: 'og' }), '$& __B__ og __B__');
});

test('contentUpdated is a real date', () => {
    assert.equal(new Date(Data.contentUpdated).toISOString().slice(0, 10), Data.contentUpdated);
});
