import assert from 'node:assert/strict';
import { after, describe, test } from 'node:test';
import { Data } from '../js/data.js';
import { toIsoDate } from '../js/holiday-stats.js';
import {
    addDays, getCountdown, getDayStart, getDayStatus, getDaysBetween, getNextHolliday, getNextMidnight, getToday
} from '../js/romania-date.js';

const HOUR = 60 * 60 * 1000;
const at = (iso) => new Date(iso);
const nextDate = (isoDate) => toIsoDate(getNextHolliday(Data, isoDate).date);
const dayLength = (isoDate) => (getDayStart(addDays(isoDate, 1)) - getDayStart(isoDate)) / HOUR;

const originalTimeZone = process.env.TZ;
after(() => {
    if (originalTimeZone === undefined) {
        delete process.env.TZ;
    } else {
        process.env.TZ = originalTimeZone;
    }
});

// Every result must be the same wherever the code runs. Offsets below are Romanian
// time: +02:00 in winter, +03:00 in summer.
for (const timeZone of ['UTC', 'Europe/Bucharest', 'America/Los_Angeles', 'Pacific/Auckland']) {
    describe(`system time zone ${timeZone}`, () => {
        // Set in each test, because describe callbacks all run before any test does.
        const check = (name, run) => test(name, () => {
            process.env.TZ = timeZone;
            assert.equal(new Date(2026, 0, 1).getTimezoneOffset(), {
                'UTC': 0, 'Europe/Bucharest': -120, 'America/Los_Angeles': 480, 'Pacific/Auckland': -780
            }[timeZone], 'the system time zone was not applied');
            run();
        });

        check('today changes at Romanian midnight, in winter and in summer', () => {
            assert.equal(getToday(at('2026-11-29T23:59:59.999+02:00')), '2026-11-29');
            assert.equal(getToday(at('2026-11-30T00:00:00+02:00')), '2026-11-30');
            assert.equal(getToday(at('2026-11-30T00:01:00+02:00')), '2026-11-30');
            assert.equal(getToday(at('2026-07-14T23:59:00+03:00')), '2026-07-14');
            assert.equal(getToday(at('2026-07-15T00:01:00+03:00')), '2026-07-15');
        });

        check('next midnight is exact, including at midnight itself', () => {
            assert.equal(getNextMidnight(at('2026-11-29T23:59:59.999+02:00')).toISOString(), '2026-11-29T22:00:00.000Z');
            assert.equal(getNextMidnight(at('2026-11-30T00:00:00+02:00')).toISOString(), '2026-11-30T22:00:00.000Z');
            assert.equal(getNextMidnight(at('2026-07-15T12:00:00+03:00')).toISOString(), '2026-07-15T21:00:00.000Z');
        });

        check('clock-change days last 23 and 25 hours', () => {
            for (const [spring, autumn] of [['2026-03-29', '2026-10-25'], ['2027-03-28', '2027-10-31'], ['2028-03-26', '2028-10-29']]) {
                assert.equal(dayLength(spring), 23, spring);
                assert.equal(dayLength(autumn), 25, autumn);
                assert.equal(dayLength(addDays(spring, -1)), 24);
                assert.equal(dayLength(addDays(spring, 1)), 24);
                assert.equal(dayLength(addDays(autumn, -1)), 24);
                assert.equal(dayLength(addDays(autumn, 1)), 24);
            }
        });

        check('every day from 2025 to 2028 starts at its own midnight', () => {
            for (let day = '2025-01-01'; day < '2029-01-01'; day = addDays(day, 1)) {
                const start = getDayStart(day);
                assert.equal(getToday(start), day);
                assert.equal(getToday(new Date(start - 1)), addDays(day, -1));
            }
        });

        check('the next midnight is right on both sides of a clock change', () => {
            for (const now of ['2027-03-28T02:59:59+02:00', '2027-03-28T04:00:00+03:00', '2027-03-28T23:30:00+03:00']) {
                assert.equal(getNextMidnight(at(now)).toISOString(), '2027-03-28T21:00:00.000Z', now);
            }
            for (const now of ['2027-10-31T03:30:00+03:00', '2027-10-31T03:30:00+02:00', '2027-10-31T23:30:00+02:00']) {
                assert.equal(getNextMidnight(at(now)).toISOString(), '2027-10-31T22:00:00.000Z', now);
            }
        });

        check('the day count changes only at midnight when the clocks change', () => {
            // Spring: the next holiday is Good Friday, 30 April 2027.
            for (const now of ['2027-03-27T00:00:00+02:00', '2027-03-27T22:59:59+02:00', '2027-03-27T23:00:00+02:00', '2027-03-27T23:59:59+02:00']) {
                assert.equal(getCountdown(at(now), '2027-04-30').days, 33, now);
            }
            for (const now of ['2027-03-28T00:00:00+02:00', '2027-03-28T04:00:00+03:00', '2027-03-28T23:59:59+03:00']) {
                assert.equal(getCountdown(at(now), '2027-04-30').days, 32, now);
            }
            // Autumn: the next holiday is 30 November 2027.
            for (const now of ['2027-10-31T00:00:00+03:00', '2027-10-31T00:59:59+03:00', '2027-10-31T01:00:00+03:00', '2027-10-31T23:59:59+02:00']) {
                assert.equal(getCountdown(at(now), '2027-11-30').days, 29, now);
            }
            assert.equal(getCountdown(at('2027-11-01T00:00:00+02:00'), '2027-11-30').days, 28);
        });

        check('the countdown shows the real time left until midnight', () => {
            assert.deepEqual(getCountdown(at('2026-12-01T13:30:15+02:00'), '2026-12-25'), { days: 23, hours: 10, minutes: 29, seconds: 44 });
            assert.deepEqual(getCountdown(at('2026-12-24T23:59:58.500+02:00'), '2026-12-25'), { days: 0, hours: 0, minutes: 0, seconds: 1 });
            assert.deepEqual(getCountdown(at('2026-12-01T00:00:00+02:00'), '2026-12-25'), { days: 23, hours: 23, minutes: 59, seconds: 59 });
            assert.equal(getCountdown(at('2027-03-28T00:00:00+02:00'), '2027-04-30').hours, 22);
            assert.equal(getCountdown(at('2027-10-31T00:00:00+03:00'), '2027-11-30').hours, 24);
        });

        check('the countdown stops at zero', () => {
            const zero = { days: 0, hours: 0, minutes: 0, seconds: 0 };
            assert.deepEqual(getCountdown(at('2026-12-25T00:00:00+02:00'), '2026-12-25'), zero);
            assert.deepEqual(getCountdown(at('2026-12-27T12:00:00+02:00'), '2026-12-25'), zero);
        });

        check('New Year moves to the next year at Romanian midnight', () => {
            const before = at('2026-12-31T23:59:59+02:00');
            const midnight = at('2027-01-01T00:00:00+02:00');
            assert.equal(getToday(before), '2026-12-31');
            assert.equal(getToday(midnight), '2027-01-01');
            assert.equal(getNextMidnight(before).getTime(), midnight.getTime());
            assert.equal(getDayStatus(Data, getToday(before)).isFree, false);
            assert.equal(getDayStatus(Data, getToday(midnight)).holliday.name, 'Anul Nou');
            assert.equal(nextDate('2026-12-31'), '2027-01-01');
            assert.equal(nextDate('2027-01-01'), '2027-01-02');
            assert.equal(nextDate('2027-01-02'), '2027-01-06');
        });

        check('day status tells holidays, weekends and working days apart', () => {
            const status = (isoDate) => {
                const { dayIndex, isWeekend, holliday, isFree } = getDayStatus(Data, isoDate);
                return [dayIndex, isWeekend, holliday?.name ?? null, isFree];
            };
            assert.deepEqual(status('2026-11-29'), [0, true, null, true]);
            assert.deepEqual(status('2026-11-30'), [1, false, 'Sfântul Andrei', true]);
            assert.deepEqual(status('2026-12-02'), [3, false, null, false]);
            assert.deepEqual(status('2026-12-26'), [6, true, 'Crăciunul', true]);
        });
    });
}

test('day arithmetic handles month ends, leap days and New Year', () => {
    assert.equal(addDays('2028-02-28', 1), '2028-02-29');
    assert.equal(addDays('2027-02-28', 1), '2027-03-01');
    assert.equal(addDays('2026-12-31', 1), '2027-01-01');
    assert.equal(addDays('2027-01-01', -1), '2026-12-31');
    assert.equal(getDaysBetween('2027-03-27', '2027-03-29'), 2);
    assert.equal(getDaysBetween('2028-01-01', '2029-01-01'), 366);
});

test('the next holiday is never today', () => {
    assert.equal(nextDate('2026-11-29'), '2026-11-30');
    assert.equal(nextDate('2026-11-30'), '2026-12-01');
    assert.equal(nextDate('2026-12-01'), '2026-12-25');
});

test('missing years give no answer instead of a wrong one', () => {
    assert.equal(getDayStatus(Data, '2031-12-25'), null);
    assert.equal(getDayStatus(Data, '2024-12-25'), null);
    assert.equal(getNextHolliday(Data, '2031-01-01'), null);

    const withGap = { hollidays: { 2026: Data.hollidays[2026], 2028: Data.hollidays[2028] } };
    assert.equal(getNextHolliday(withGap, '2026-12-26'), null);
});
