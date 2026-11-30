// Shared date logic, always in Romanian time (Europe/Bucharest), whatever the server's
// or the visitor's own time zone is. No DOM and no dependencies, so it runs in Node and
// in the browser.
//
// Nothing here reads the clock: callers pass `now` (a Date), so any moment can be
// tested. Calendar days are 'YYYY-MM-DD' strings, and day arithmetic is done on those
// in UTC, where every day has 24 hours. Only getDayStart converts a day back to a real
// moment, because Romanian days have 23 or 25 hours when the clocks change.
import { getYearHollidays, toIsoDate } from './holiday-stats.js';

const TIME_ZONE = 'Europe/Bucharest';
const DAY_MS = 24 * 60 * 60 * 1000;

const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: TIME_ZONE,
    calendar: 'gregory',
    numberingSystem: 'latn',
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
});

function getParts(date) {
    return Object.fromEntries(formatter.formatToParts(date).map(({ type, value }) => [type, value]));
}

// How far Romanian time is ahead of UTC at `date`, in milliseconds.
function getOffset(date) {
    const { year, month, day, hour, minute, second } = getParts(date);
    const wallClock = Date.UTC(year, month - 1, day, hour, minute, second);
    return wallClock - Math.floor(date.getTime() / 1000) * 1000;
}

export function getToday(now) {
    const { year, month, day } = getParts(now);
    return `${year}-${month}-${day}`;
}

export function getIsoYear(isoDate) {
    return Number(isoDate.slice(0, 4));
}

export function addDays(isoDate, count) {
    return new Date(Date.parse(isoDate) + count * DAY_MS).toISOString().slice(0, 10);
}

export function getDaysBetween(fromIsoDate, toIsoDay) {
    return (Date.parse(toIsoDay) - Date.parse(fromIsoDate)) / DAY_MS;
}

// The moment a Romanian calendar day starts. Romania changes its clocks at 03:00/04:00,
// so every midnight exists exactly once. The second pass corrects the offset if the
// first guess landed on the other side of a clock change.
export function getDayStart(isoDate) {
    const utcMidnight = Date.parse(isoDate);
    const guess = utcMidnight - getOffset(new Date(utcMidnight));
    return new Date(utcMidnight - getOffset(new Date(guess)));
}

export function getNextMidnight(now) {
    return getDayStart(addDays(getToday(now), 1));
}

// Whether a day is free and why, or null if its year has no data: without the list, a
// holiday would be reported as a working day.
export function getDayStatus(data, isoDate) {
    const yearHollidays = getYearHollidays(data, getIsoYear(isoDate));
    if (!yearHollidays) {
        return null;
    }

    const dayIndex = new Date(isoDate).getUTCDay();
    const isWeekend = dayIndex === 0 || dayIndex === 6;
    const holliday = yearHollidays.find(({ date }) => toIsoDate(date) === isoDate) ?? null;
    return { date: isoDate, dayIndex, isWeekend, holliday, isFree: isWeekend || holliday !== null };
}

// The first holiday after `isoDate` (never on it), or null if the data runs out. It
// stops at the first missing year instead of skipping over that year's holidays.
export function getNextHolliday(data, isoDate) {
    for (let year = getIsoYear(isoDate); ; year++) {
        const yearHollidays = getYearHollidays(data, year);
        if (!yearHollidays) {
            return null;
        }
        const next = yearHollidays.find(({ date }) => toIsoDate(date) > isoDate);
        if (next) {
            return next;
        }
    }
}

// The full days between today and `targetIsoDate`, not counting either of them.
export function getFullDaysLeft(today, targetIsoDate) {
    return Math.max(0, getDaysBetween(today, targetIsoDate) - 1);
}

// Time left until a Romanian calendar day starts: the full days after today, plus the
// time left today. `days` therefore changes only at Romanian midnight, so it always
// matches HTML cached until then. On the 25-hour day, `hours` starts at 24.
export function getCountdown(now, targetIsoDate) {
    const today = getToday(now);
    if (targetIsoDate <= today) {
        return { days: 0, hours: 0, minutes: 0, seconds: 0 };
    }

    // Minus 1 ms so that exactly midnight shows 23:59:59, not 24:00:00.
    const secondsLeft = Math.floor((getNextMidnight(now) - now - 1) / 1000);
    return {
        days: getFullDaysLeft(today, targetIsoDate),
        hours: Math.floor(secondsLeft / 3600),
        minutes: Math.floor((secondsLeft % 3600) / 60),
        seconds: secondsLeft % 60
    };
}
