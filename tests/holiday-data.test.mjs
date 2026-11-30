import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { Data } from '../js/data.js';
import { getDisplayHollidays, getUpcomingHollidays, getYearHollidays, getYears, toIsoDate } from '../js/holiday-stats.js';
import { addDays } from '../js/romania-date.js';

const years = getYears(Data);

// Orthodox Easter: Meeus' Julian algorithm, plus 13 days for the Gregorian calendar
// (valid 1900-2099).
function getOrthodoxEaster(year) {
    const a = year % 4;
    const b = year % 7;
    const c = year % 19;
    const d = (19 * c + 15) % 30;
    const e = (2 * a + 4 * b - d + 34) % 7;
    const n = d + e + 114;
    return new Date(Date.UTC(year, Math.floor(n / 31) - 1, (n % 31) + 1 + 13)).toISOString().slice(0, 10);
}

test('years are consecutive and include the current year and the next', () => {
    assert.deepEqual(years, years.map((_, index) => years[0] + index));
    assert.ok(years.includes(Data.currentYear));
    assert.ok(years.includes(Data.currentYear + 1));
});

test('each list has only real, unique dates from its own year, in order', () => {
    for (const year of years) {
        const dates = getYearHollidays(Data, year).map(({ date }) => toIsoDate(date));
        assert.deepEqual(dates, [...new Set(dates)].sort(), `${year}: order or duplicates`);
        for (const date of dates) {
            assert.ok(date.startsWith(`${year}-`), `${date} is listed under ${year}`);
            assert.equal(addDays(date, 0), date, `${date} is not a real date`);
        }
    }
});

test('each list has exactly the legal holidays for its year', () => {
    const fixed = ['01-01', '01-02', '01-06', '01-07', '01-24', '05-01', '06-01', '08-15', '11-30', '12-01', '12-25', '12-26'];
    for (const year of years) {
        const easter = getOrthodoxEaster(year);
        const movable = [-2, 0, 1, 49, 50].map((offset) => addDays(easter, offset));
        const expected = [...new Set([...fixed.map((day) => `${year}-${day}`), ...movable])].sort();
        assert.deepEqual(getYearHollidays(Data, year).map(({ date }) => toIsoDate(date)), expected);
    }
});

test('a missing year returns nothing', () => {
    for (const year of [years[0] - 1, years.at(-1) + 1, 2031, null, undefined, 'constructor', '__proto__']) {
        assert.equal(getYearHollidays(Data, year), null, String(year));
    }
    assert.deepEqual(getUpcomingHollidays(Data, 2031), []);
});

test('home lists the whole year plus 1-2 January of the next, if there is data for it', () => {
    const dates = getDisplayHollidays(Data, 2027).map(({ date }) => date);
    assert.equal(dates.length, 19);
    assert.deepEqual(dates.slice(-2), ['01/01/2028', '02/01/2028']);

    const lastYear = years.at(-1);
    assert.deepEqual(getDisplayHollidays(Data, lastYear), getYearHollidays(Data, lastYear));
});

test('every year has a page, and every year page has data', () => {
    const root = new URL('../', import.meta.url);
    const pages = readdirSync(root).filter((name) => /^zile-libere-\d{4}$/.test(name)).sort();
    assert.deepEqual(pages, years.map((year) => `zile-libere-${year}`));
    for (const page of pages) {
        assert.ok(existsSync(new URL(`${page}/index.html`, root)), `${page}/index.html`);
    }
});
