// Builds each page's content from the holiday data. No Vite, file system or clock
// access, so the Vite build and the server (server/) both use it.
import {
    computeYearStats, getDayIndex, getDisplayHollidays, getUpcomingHollidays, getYear, getYearHollidays,
    getYears, toIsoDate
} from '../js/holiday-stats.js';
import { buildDayAnswer, formatDay, getDayContent, getRowMark } from '../js/day-content.js';
import { addDays, getDayStatus, getIsoYear, getToday } from '../js/romania-date.js';

export const SITE_URL = 'https://candeliber.com';

export const getYearPath = (year) => `/zile-libere-${year}/`;

// The year the static pages are built for: Romania's year at `now`, the time of the
// build. The static home also shows next year's first days and takes its pre-paint theme
// from both years' holidays, so this throws if either year has no data. The build then
// fails, instead of making a static fallback that is already out of date.
export function getStaticYear(data, now) {
    const year = getIsoYear(getToday(now));
    const missing = [year, year + 1].filter((needed) => !getYearHollidays(data, needed));
    if (missing.length) {
        throw new Error(`No holiday data for ${missing.join(' and ')}: add it to js/data.js before building`);
    }
    return year;
}

// Every indexable page. All of them are self-canonical, so all are in the sitemap.
export function getPagePaths(data) {
    return ['/', ...getYears(data).map(getYearPath)];
}

// `lastmod` is when a page's content last changed, not the request or build date. Every
// 1 January, home moves to the new year and the previous year's page becomes a past one.
export function buildSitemap(data, currentYear) {
    const newYear = `${currentYear}-01-01`;
    const changedAtNewYear = ['/', getYearPath(currentYear - 1)];
    const urls = getPagePaths(data).map((path) => {
        const lastmod = changedAtNewYear.includes(path) && newYear > data.contentUpdated ? newYear : data.contentUpdated;
        return `  <url>\n    <loc>${SITE_URL}${path}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>\n`;
    });
    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('')}</urlset>\n`;
}

function buildStatsSentence(yearHollidays, year) {
    const { total, weekdayCount, longWeekends } = computeYearStats(yearHollidays, year);
    return `În total, în ${year} sunt <strong>${total}</strong> zile libere, dintre care ` +
        `<strong>${weekdayCount}</strong> pică în cursul săptămânii. Numărul weekend-urilor ` +
        `prelungite (weekend-uri în care ziua de vineri de dinainte sau ziua de luni de după ` +
        `sunt libere) este de <strong>${longWeekends}</strong>.`;
}

// Home shows the current year plus next year's Jan 1-2 (see getDisplayHollidays), so
// those trailing rows get the year appended to their name (and month separator) to
// stay visually distinct, same as the site has always done by hand ("Anul Nou 2027").
//
// Each row's leading dot uses the weekday color for a "bonus" weekday holiday and the
// muted color when the holiday already falls on a weekend. Rows carry their ISO date
// (data-date) so js/main.js can mark past/today/next rows by date instead of by index,
// since the month separator rows mean row index no longer maps to holiday index.
//
// With `today`, rows also get the past/today/next marks from getRowMark, which
// updateHollidaysList in js/main.js uses too.
function buildTableRows(hollidays, localization, { baseYear, suffixOtherYears, today = null, nextDate = null }) {
    let lastMonthLabel = '';
    return hollidays.map((holliday) => {
        const year = getYear(holliday.date);
        const yearSuffix = suffixOtherYears && year !== baseYear ? ` ${year}` : '';
        const name = holliday.name + yearSuffix;
        const [day, month] = holliday.date.split('/').map(Number);
        const monthName = localization.months[month - 1];
        const monthLabel = monthName + yearSuffix;
        const dayIndex = getDayIndex(holliday.date);
        const dayName = localization.days[dayIndex];
        const isWeekendDay = dayIndex === 0 || dayIndex === 6;
        const dotClass = isWeekendDay ? 'dot--weekend' : 'dot--weekday';
        const iso = toIsoDate(holliday.date);
        const { isPast, isCurrent, tag: tagText } = getRowMark(iso, today, nextDate);
        const rowClass = 'days-list__holliday' + (isPast ? ' days-list__holliday--past' : '') +
            (isCurrent ? ' days-list__holliday--current' : '');
        const tag = tagText ? `<span class="tag">${tagText}</span>` : '';

        let monthRow = '';
        if (monthLabel !== lastMonthLabel) {
            monthRow = `<tr class="days-list__month${isPast ? ' days-list__month--past' : ''}"><td colspan="3">${monthLabel}</td></tr>\n        `;
            lastMonthLabel = monthLabel;
        }

        return monthRow +
            `<tr class="${rowClass}" data-date="${iso}">` +
            `<td><span class="dot ${dotClass}"></span></td>` +
            `<td class="days-list__date-cell">${day} ${monthName} <span class="days-list__weekday">(${dayName})</span></td>` +
            `<td><div class="days-list__name-cell"><span class="days-list__name">${name}</span>${tag}</div></td>` +
            `</tr>`;
    }).join('\n        ');
}

function buildJsonLd(yearHollidays, year, pageUrl) {
    return JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'WebSite',
                name: 'Când e liber?',
                url: `${SITE_URL}/`,
                inLanguage: 'ro'
            },
            {
                '@type': 'ItemList',
                name: `Zilele libere din ${year} în România`,
                url: pageUrl,
                // Plain ListItems, not Event: Google's Event rich results need a specific
                // Place with an address, which doesn't fit a country-wide public holiday,
                // so an Event wrapper here would be valid but pointless markup.
                itemListElement: yearHollidays.map((holliday, index) => ({
                    '@type': 'ListItem',
                    position: index + 1,
                    name: holliday.name,
                    description: toIsoDate(holliday.date)
                }))
            }
        ]
    });
}

// Links to every year that has data, since each one has its own page. A year page links
// to the others, never to itself; home and 404 (ownYear = null) link to all of them.
// Anchors spell out "Zile libere YYYY" so the link text itself describes the target page.
function buildYearLinks(years, ownYear) {
    const links = years
        .filter((year) => year !== ownYear)
        .map((year) => `<a href="${getYearPath(year)}">Zile libere ${year}</a>`);
    const list = links.length > 1
        ? `${links.slice(0, -1).join(', ')} sau ${links[links.length - 1]}`
        : links.join('');
    return `Vezi și: ${list}.`;
}

// Title/OG title/description per page type. Home targets the live "next day off"
// query; year pages target "zile libere YYYY" and say what the page actually has
// (no countdown there). Past years read in the past tense.
const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

function buildMeta({ isYearPage, year, currentYear, stats }) {
    const total = plural(stats.total, 'zi liberă', 'zile libere');
    const weekdays = `${stats.weekdayCount} în cursul săptămânii`;
    const minivacations = plural(stats.longWeekends, 'minivacanță', 'minivacanțe');
    if (!isYearPage) {
        return {
            title: `Când e următoarea zi liberă? Zile libere ${year} | Când e liber?`,
            ogTitle: `Când e următoarea zi liberă? Zile libere ${year}`,
            description: `Numărătoare inversă live până la următoarea zi liberă legală din România. ` +
                `Lista completă a zilelor libere din ${year}: ${total} (${weekdays}) și ${minivacations}.`
        };
    }
    if (year < currentYear) {
        return {
            title: `Zile libere ${year} în România: lista sărbătorilor legale | Când e liber?`,
            ogTitle: `Zile libere ${year} în România: lista sărbătorilor legale`,
            description: `Toate zilele libere legale din ${year} în România: au fost ${total} ` +
                `(${weekdays}) și ${minivacations} (weekend-uri prelungite).`
        };
    }
    return {
        title: `Zile libere ${year} în România: calendar și minivacanțe | Când e liber?`,
        ogTitle: `Zile libere ${year} în România: calendar și minivacanțe`,
        description: `Calendarul complet al zilelor libere legale din ${year} în România: ${total} ` +
            `(${weekdays}) și ${minivacations} (weekend-uri prelungite).`
    };
}

// Home's title and description on the server, where the page answers "azi/mâine e liber?".
function buildLiveMeta(data, today) {
    const tomorrow = getDayStatus(data, addDays(today, 1));
    return {
        title: 'Azi sau mâine e liber? Următoarea zi liberă | Când e liber?',
        ogTitle: 'Azi sau mâine e liber? Următoarea zi liberă',
        description: tomorrow?.holliday
            ? `Mâine, ${formatDay(data, tomorrow)}, e liber: ${tomorrow.holliday.name}. Vezi dacă azi sau mâine ` +
                'e zi liberă și câte zile mai sunt până la următoarea sărbătoare legală.'
            : 'Azi e liber? Mâine e liber? Vezi pe loc dacă azi, mâine sau luni e zi liberă legală în ' +
                'România și câte zile mai sunt până la următoarea sărbătoare.'
    };
}

// Home's date-dependent tokens. In the static build there is no today: main.js fills
// them in, and there is no Azi/Mâine block, because it would soon be wrong.
// The static build has no `today`, so its headline and countdown stay empty until
// main.js fills them in. Without JavaScript they would show a broken sentence and a zero
// countdown, so NO_JS_STYLE hides them then. It's a <noscript> style, not `hidden`, so
// the layout doesn't shift when the script runs. The server's pages don't need it.
const NO_JS_STYLE = '<noscript><style>#headline,#countdown{display:none}</style></noscript>';

function buildDayTokens(data, today) {
    const content = today === null ? null : getDayContent(data, today);
    const next = content?.next;
    return {
        NO_JS_STYLE: content ? '' : NO_JS_STYLE,
        STATE: content?.state ?? 'work',
        BADGE: content?.badge ?? '',
        DAY_ANSWER: content
            ? `<section class="day-answer loose" id="day_answer" data-date="${today}" ` +
                `aria-label="Azi, mâine și următoarele zile">${buildDayAnswer(data, today)}</section>`
            : '',
        NEXT_HIDDEN: content && !next ? 'hidden' : '',
        NEXT_DATE: next?.date ?? '',
        NEXT_NAME: next?.name ?? '',
        NEXT_DAY: next?.day ?? '',
        COUNTDOWN_DAYS: String(content?.days ?? 0),
        COUNTDOWN_DAYS_LABEL: content?.daysLabel ?? 'zile'
    };
}

// What the server needs for the 404 page. Unlike buildPageTokens, it never returns null.
export function buildNotFoundTokens(data) {
    return { YEAR_LINKS: buildYearLinks(getYears(data), null) };
}

// What the server needs for a page on a given Romanian date, or null without data.
export function buildLivePageTokens(data, { pageYear, today }) {
    return buildPageTokens(data, { pageYear, currentYear: getIsoYear(today), today });
}

// The values for a page's __TOKEN__ placeholders, keyed by token name. `pageYear` is the
// year page's year, or null for home and 404, which show `currentYear`. Returns null if
// there is no data for the year, and the build should fail. `today` is the Romanian date
// on the server, or null in the static build. It only changes home.
//
// Canonical strategy: every page is self-canonical, permanently. Each year has one
// stable URL (/zile-libere-YYYY/) that keeps its ranking signals from one year to the
// next, instead of the current year's page canonicalizing to home and then flipping
// back every January. Home has its own target (the live "next day off" countdown) and
// links to every year page.
export function buildPageTokens(data, { pageYear, currentYear, today = null }) {
    const isYearPage = pageYear !== null;
    const year = isYearPage ? pageYear : currentYear;
    const yearHollidays = getYearHollidays(data, year);
    if (!yearHollidays) {
        return null;
    }

    const canonicalUrl = SITE_URL + (isYearPage ? getYearPath(year) : '/');
    const homeDay = isYearPage ? null : today;
    const { title, ogTitle, description } = homeDay !== null ? buildLiveMeta(data, homeDay) : buildMeta({
        isYearPage,
        year,
        currentYear,
        stats: computeYearStats(yearHollidays, year)
    });
    const displayHollidays = isYearPage ? yearHollidays : getDisplayHollidays(data, year);

    return {
        TITLE: title,
        OG_TITLE: ogTitle,
        DESCRIPTION: description,
        CANONICAL_URL: canonicalUrl,
        OG_URL: canonicalUrl,
        H1: `Zile libere ${year} în România`,
        HEADING: `Lista completă a zilelor libere din ${year}`,
        STATS: buildStatsSentence(yearHollidays, year),
        TABLE_ROWS: buildTableRows(displayHollidays, data.localization, {
            baseYear: year,
            suffixOtherYears: !isYearPage,
            today: homeDay,
            nextDate: homeDay !== null ? getDayContent(data, homeDay).next?.isoDate : null
        }),
        ...(isYearPage ? {} : buildDayTokens(data, homeDay)),
        YEAR_LINKS: buildYearLinks(getYears(data), isYearPage ? year : null),
        // ISO dates for index.html's pre-paint work/fun script: the current and next
        // year's holidays, the only ones "today" can be until the next January's build.
        HOLLIDAY_DATES: JSON.stringify(
            getUpcomingHollidays(data, currentYear).map((holliday) => toIsoDate(holliday.date))
        ),
        JSON_LD: buildJsonLd(yearHollidays, year, canonicalUrl)
    };
}

// Replaces each __TOKEN__ that has a value and leaves the rest alone. The replacement
// is a function so that a "$" in a value is never treated as a replacement pattern.
export function renderTemplate(template, tokens) {
    return template.replace(/__([A-Z0-9]+(?:_[A-Z0-9]+)*)__/g, (placeholder, name) =>
        Object.hasOwn(tokens, name) ? tokens[name] : placeholder);
}
