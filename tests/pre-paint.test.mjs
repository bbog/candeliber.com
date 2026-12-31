import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, test } from 'node:test';
import vm from 'node:vm';
import { Data } from '../js/data.js';
import { addDays, getDayStart, getDayStatus, getToday } from '../js/romania-date.js';
import { buildPageTokens, getStaticYear, renderTemplate } from '../lib/page-content.js';

// The static home page's pre-paint script can't import romania-date.js, so it has its own copy of
// the check. This runs that script as it is in the page and compares the two.
const template = readFileSync(new URL('../partials/pre-paint.html', import.meta.url), 'utf8');
// The year a build made now is for, like the static page the build makes.
const currentYear = getStaticYear(Data, new Date());
const html = renderTemplate(template, buildPageTokens(Data, { pageYear: null, currentYear }));
const source = html.match(/<script>\s*(\(function \(now, fun_dates\)[\s\S]*?)<\/script>/)?.[1];

function getPrePaintState(script, now) {
    const body = { dataset: {} };
    class FakeDate extends Date {
        constructor(...args) {
            super(...(args.length ? args : [now]));
        }
    }
    script.runInNewContext({ document: { body }, Date: FakeDate, Intl });
    return body.dataset.state;
}

const originalTimeZone = process.env.TZ;
after(() => {
    if (originalTimeZone === undefined) {
        delete process.env.TZ;
    } else {
        process.env.TZ = originalTimeZone;
    }
});

for (const timeZone of ['Europe/Bucharest', 'America/Los_Angeles', 'Pacific/Auckland']) {
    test(`the pre-paint theme matches the shared date logic (system time zone ${timeZone})`, () => {
        assert.ok(source, 'script not found in partials/pre-paint.html');
        process.env.TZ = timeZone;
        const script = new vm.Script(source);

        // The first and last millisecond of every day in the current and next year.
        for (let day = `${currentYear}-01-01`; day < `${currentYear + 2}-01-01`; day = addDays(day, 1)) {
            const expected = getDayStatus(Data, day).isFree ? 'fun' : 'work';
            const first = getDayStart(day);
            const last = new Date(getDayStart(addDays(day, 1)) - 1);
            assert.equal(getToday(last), day);
            assert.equal(getPrePaintState(script, first.getTime()), expected, `start of ${day}`);
            assert.equal(getPrePaintState(script, last.getTime()), expected, `end of ${day}`);
        }
    });
}
