// The text and HTML that depend on today's date. The server puts them in the page and
// main.js updates them at midnight, so both must come from here. No DOM and no clock:
// callers pass the Romanian date (YYYY-MM-DD).
import { getDayIndex, toIsoDate } from './holiday-stats.js';
import { addDays, getDayStatus, getFullDaysLeft, getNextHolliday } from './romania-date.js';

// Romanian singular vs. plural unit label ("1 oră" / "2 ore").
export function pluralize(value, singular, plural) {
    return value === 1 ? singular : plural;
}

// "luni 30 noiembrie"
export function formatDay({ localization }, { date, dayIndex }) {
    const [, month, day] = date.split('-').map(Number);
    return `${localization.days[dayIndex]} ${day} ${localization.months[month - 1].toLowerCase()}`;
}

function getBadge({ messages }, status) {
    if (status.holliday) {
        return messages.holliday_state.replace('{name}', status.holliday.name);
    }
    return status.isFree ? messages.weekend_state : messages.work_state;
}

// `state` and `badge` are null if there is no data for today's year, and `next` is null
// if the data has no next holiday.
export function getDayContent(data, today) {
    const status = getDayStatus(data, today);
    const next = getNextHolliday(data, today);
    const days = next ? getFullDaysLeft(today, toIsoDate(next.date)) : 0;
    let nextContent = null;
    if (next) {
        const [day, month] = next.date.split('/').map(Number);
        nextContent = {
            isoDate: toIsoDate(next.date),
            // "30 Noiembrie", same format as the holidays table's date column.
            date: `${day} ${data.localization.months[month - 1]}`,
            name: next.name,
            day: data.localization.days[getDayIndex(next.date)]
        };
    }

    return {
        state: status && (status.isFree ? 'fun' : 'work'),
        badge: status && getBadge(data, status),
        next: nextContent,
        days,
        daysLabel: pluralize(days, 'zi', 'zile')
    };
}

// How a holidays table row is marked: past, today's holiday ("Azi") or the next one
// ("Urmează"). The server uses it to build the rows and main.js to update them at
// midnight, so both mark the same rows. `today` and `nextDate` are YYYY-MM-DD, or null
// when unknown (the static build has neither), and then nothing is marked.
export function getRowMark(isoDate, today, nextDate) {
    const isToday = today !== null && isoDate === today;
    const isNext = nextDate != null && isoDate === nextDate;
    return {
        isPast: today !== null && isoDate < today,
        isCurrent: isToday || isNext,
        tag: isToday ? 'Azi' : isNext ? 'Urmează' : null
    };
}

function buildAnswerLine(data, label, status) {
    let answer = '<strong>zi lucrătoare</strong>';
    if (status.holliday) {
        answer = `<strong>liber</strong> – ${status.holliday.name}`;
    } else if (status.isWeekend) {
        answer = '<strong>liber</strong> (weekend)';
    }
    return `<p class="day-answer__line"><strong>${label}</strong>, ${formatDay(data, status)}: ${answer}</p>`;
}

function buildWeekDay({ localization }, { date, dayIndex, holliday, isWeekend, isFree }) {
    const label = holliday ? 'liber' : isWeekend ? 'weekend' : 'lucrătoare';
    const className = isFree ? 'week__day week__day--free' : 'week__day';
    return `<li class="${className}">${localization.shortDays[dayIndex]} ${Number(date.slice(8))} · ${label}</li>`;
}

// The contents of the Azi/Mâine block: both answers, then the 7 days from tomorrow. Days
// without data are left out, and without data for today it's empty.
export function buildDayAnswer(data, today) {
    const todayStatus = getDayStatus(data, today);
    if (!todayStatus) {
        return '';
    }

    const week = [1, 2, 3, 4, 5, 6, 7]
        .map((count) => getDayStatus(data, addDays(today, count)))
        .filter((status) => status !== null);
    const lines = [buildAnswerLine(data, 'Azi', todayStatus)];
    const tomorrow = getDayStatus(data, addDays(today, 1));
    if (tomorrow) {
        lines.push(buildAnswerLine(data, 'Mâine', tomorrow));
    }
    if (week.length) {
        lines.push(`<ul class="week">${week.map((status) => buildWeekDay(data, status)).join('')}</ul>`);
    }
    return lines.join('');
}
