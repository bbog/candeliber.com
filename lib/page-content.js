// Builds each page's content from the holiday data. No Vite, file system or clock
// access, so the Vite build and a server can produce the same HTML from it.
import {
    computeYearStats, getDayIndex, getDisplayHollidays, getUpcomingHollidays, getYear, getYearHollidays,
    getYears, toIsoDate
} from '../js/holiday-stats.js';

export const SITE_URL = 'https://candeliber.com';

export const getYearPath = (year) => `/zile-libere-${year}/`;

// Every indexable page. All of them are self-canonical, so all are in the sitemap.
export function getPagePaths(data) {
    return ['/', ...getYears(data).map(getYearPath)];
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
function buildTableRows(hollidays, localization, { baseYear, suffixOtherYears }) {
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

        let monthRow = '';
        if (monthLabel !== lastMonthLabel) {
            monthRow = `<tr class="days-list__month"><td colspan="3">${monthLabel}</td></tr>\n        `;
            lastMonthLabel = monthLabel;
        }

        return monthRow +
            `<tr class="days-list__holliday" data-date="${iso}">` +
            `<td><span class="dot ${dotClass}"></span></td>` +
            `<td class="days-list__date-cell">${day} ${monthName} <span class="days-list__weekday">(${dayName})</span></td>` +
            `<td><div class="days-list__name-cell"><span class="days-list__name">${name}</span></div></td>` +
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

// The values for a page's __TOKEN__ placeholders, keyed by token name. `pageYear` is the
// year page's year, or null for home and 404, which show `currentYear`. Returns null if
// there is no data for the year: a server should answer 404, and the build should fail.
//
// Canonical strategy: every page is self-canonical, permanently. Each year has one
// stable URL (/zile-libere-YYYY/) that keeps its ranking signals from one year to the
// next, instead of the current year's page canonicalizing to home and then flipping
// back every January. Home has its own target (the live "next day off" countdown) and
// links to every year page.
export function buildPageTokens(data, { pageYear, currentYear }) {
    const isYearPage = pageYear !== null;
    const year = isYearPage ? pageYear : currentYear;
    const yearHollidays = getYearHollidays(data, year);
    if (!yearHollidays) {
        return null;
    }

    const canonicalUrl = SITE_URL + (isYearPage ? getYearPath(year) : '/');
    const { title, ogTitle, description } = buildMeta({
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
            suffixOtherYears: !isYearPage
        }),
        YEAR_LINKS: buildYearLinks(getYears(data), isYearPage ? year : null),
        // ISO dates for index.html's pre-paint work/fun script: the current and next
        // year's holidays, the only ones "today" can be while currentYear is up to date.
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
