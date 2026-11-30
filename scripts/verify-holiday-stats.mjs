import { Data } from '../js/data.js';
import { computeYearStats, getYearHollidays, getYears } from '../js/holiday-stats.js';

// Known-correct values, worked out by hand (2026) or cross-checked against
// officeholidays.com + a Meeus Julian Orthodox Easter computation (2027) against
// Codul muncii art. 139. 2028 was worked out by hand: Easter on 16 April (Meeus Julian
// computation, cross-checked against published calendars), 4 of the 17 days on a
// weekend (1-2 Jan, 16 Apr, 4 Jun), and long weekends next to 7 Jan, 24 Jan,
// 14/17 Apr, 1 May, 5 Jun, 1 Dec and 25 Dec. Add a year here once its numbers have been checked.
const expected = {
    2025: { total: 17, weekdayCount: 13, longWeekends: 7 },
    2026: { total: 16, weekdayCount: 11, longWeekends: 6 },
    2027: { total: 17, weekdayCount: 9, longWeekends: 3 },
    2028: { total: 17, weekdayCount: 13, longWeekends: 7 }
};

let failed = false;

// Romanian uses comma-below ș/ț/Ș/Ț (U+0219/U+021B/U+0218/U+021A), not the
// cedilla ş/ţ/Ş/Ţ (U+015F/U+0163/U+015E/U+0162) that some fonts/keyboards produce
// instead - catch any that sneak back into the holiday names.
const cedillaPattern = /[şţŞŢ]/;
for (const holliday of getYears(Data).flatMap((year) => getYearHollidays(Data, year))) {
    if (cedillaPattern.test(holliday.name)) {
        failed = true;
        console.error(`FAIL: "${holliday.name}" (${holliday.date}) uses a cedilla ş/ţ/Ş/Ţ letter - use comma-below ș/ț/Ș/Ț instead`);
    }
}

for (const [yearStr, expectedStats] of Object.entries(expected)) {
    const year = Number(yearStr);
    const yearHollidays = getYearHollidays(Data, year);
    if (!yearHollidays) {
        failed = true;
        console.error(`FAIL: ${year} has expected stats but no data in js/data.js`);
        continue;
    }
    const stats = computeYearStats(yearHollidays, year);
    console.log(`${year}: total=${stats.total} weekdayCount=${stats.weekdayCount} longWeekends=${stats.longWeekends}`);

    for (const [key, value] of Object.entries(expectedStats)) {
        if (stats[key] !== value) {
            failed = true;
            console.error(`FAIL: ${year} ${key} expected ${value}, got ${stats[key]}`);
        }
    }
}

for (const year of getYears(Data)) {
    if (!expected[year]) {
        failed = true;
        console.error(`FAIL: ${year} has data but no hand-verified expected stats`);
    }
}

process.exit(failed ? 1 : 0);
