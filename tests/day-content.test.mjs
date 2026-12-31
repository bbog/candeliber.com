import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildDayAnswer, getDayContent, getRowMark } from '../js/day-content.js';
import { fixedData as Data } from './fixed-data.mjs';

const getText = (html) => html.replace(/<\/(p|li)>/g, '\n').replace(/<[^>]+>/g, '').trim().split('\n');

test('the block answers for today, tomorrow and the next 7 days', () => {
    const html = buildDayAnswer(Data, '2026-11-29');
    assert.match(html, /<strong>Azi<\/strong>, duminică 29 noiembrie: <strong>liber<\/strong> \(weekend\)/);
    assert.match(html, /<strong>Mâine<\/strong>, luni 30 noiembrie: <strong>liber<\/strong> – Sfântul Andrei/);
    assert.deepEqual(getText(html), [
        'Azi, duminică 29 noiembrie: liber (weekend)',
        'Mâine, luni 30 noiembrie: liber – Sfântul Andrei',
        'Lun 30 · liber', 'Mar 1 · liber', 'Mie 2 · lucrătoare', 'Joi 3 · lucrătoare',
        'Vin 4 · lucrătoare', 'Sâm 5 · weekend', 'Dum 6 · weekend'
    ]);
});

test('working days, holidays on a weekend and New Year', () => {
    assert.deepEqual(getText(buildDayAnswer(Data, '2026-12-02')).slice(0, 2), [
        'Azi, miercuri 2 decembrie: zi lucrătoare',
        'Mâine, joi 3 decembrie: zi lucrătoare'
    ]);
    assert.equal(getText(buildDayAnswer(Data, '2026-12-26'))[0], 'Azi, sâmbătă 26 decembrie: liber – Crăciunul');
    assert.deepEqual(getText(buildDayAnswer(Data, '2026-12-31')), [
        'Azi, joi 31 decembrie: zi lucrătoare',
        'Mâine, vineri 1 ianuarie: liber – Anul Nou',
        'Vin 1 · liber', 'Sâm 2 · liber', 'Dum 3 · weekend', 'Lun 4 · lucrătoare',
        'Mar 5 · lucrătoare', 'Mie 6 · liber', 'Joi 7 · liber'
    ]);
});

test('days without data are left out', () => {
    assert.deepEqual(getText(buildDayAnswer(Data, '2028-12-30')), [
        'Azi, sâmbătă 30 decembrie: liber (weekend)',
        'Mâine, duminică 31 decembrie: liber (weekend)',
        'Dum 31 · weekend'
    ]);
    assert.deepEqual(getText(buildDayAnswer(Data, '2028-12-31')), ['Azi, duminică 31 decembrie: liber (weekend)']);
    assert.equal(buildDayAnswer(Data, '2029-01-01'), '');
});

test('the badge, theme, next holiday and days left', () => {
    assert.deepEqual(getDayContent(Data, '2026-11-30'), {
        state: 'fun',
        badge: 'Azi e liber, e Sfântul Andrei!',
        next: { isoDate: '2026-12-01', date: '1 Decembrie', name: 'Ziua Națională a României', day: 'marți' },
        days: 0,
        daysLabel: 'zile'
    });
    const workDay = getDayContent(Data, '2026-12-23');
    assert.deepEqual([workDay.state, workDay.days, workDay.daysLabel], ['work', 1, 'zi']);
    assert.equal(getDayContent(Data, '2028-12-27').next, null);
    assert.deepEqual(getDayContent(Data, '2029-01-01'), {
        state: null, badge: null, next: null, days: 0, daysLabel: 'zile'
    });
});

test('table rows are marked past, today ("Azi") or next ("Urmează")', () => {
    const today = '2026-12-01';
    const next = '2026-12-25';
    assert.deepEqual(getRowMark('2026-11-30', today, next), { isPast: true, isCurrent: false, tag: null });
    assert.deepEqual(getRowMark('2026-12-01', today, next), { isPast: false, isCurrent: true, tag: 'Azi' });
    assert.deepEqual(getRowMark('2026-12-25', today, next), { isPast: false, isCurrent: true, tag: 'Urmează' });
    assert.deepEqual(getRowMark('2026-12-26', today, next), { isPast: false, isCurrent: false, tag: null });
});

test('without today or a next holiday, rows are not marked', () => {
    const unmarked = { isPast: false, isCurrent: false, tag: null };
    assert.deepEqual(getRowMark('2026-12-01', null, null), unmarked);
    assert.deepEqual(getRowMark('2026-12-01', '2026-11-30', null), unmarked);
    assert.deepEqual(getRowMark('2026-12-01', '2026-11-30', undefined), unmarked);
});
