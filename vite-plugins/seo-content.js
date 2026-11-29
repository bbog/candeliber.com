import { readFileSync } from 'node:fs';
import { Data } from '../js/data.js';
import { computeYearStats, getDayIndex, getDisplayHollidays, getYear, getYearHollidays, toIsoDate } from '../js/holiday-stats.js';

const SITE_URL = 'https://candeliber.com';
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)));

// The illustrated work/fun background scenes are plain inline SVG kept in partials/,
// injected here so the same markup isn't copy-pasted into every HTML entry. Read on
// every transform (not once at load) so edits show up in the dev server right away.
const readPartial = (name) => readFileSync(new URL(`../partials/${name}`, import.meta.url), 'utf8').trim();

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
function buildTableRows(hollidays, { baseYear, suffixOtherYears }) {
    let lastMonthLabel = '';
    return hollidays.map((holliday) => {
        const year = getYear(holliday.date);
        const yearSuffix = suffixOtherYears && year !== baseYear ? ` ${year}` : '';
        const name = holliday.name + yearSuffix;
        const [day, month] = holliday.date.split('/').map(Number);
        const monthName = Data.localization.months[month - 1];
        const monthLabel = monthName + yearSuffix;
        const dayIndex = getDayIndex(holliday.date);
        const dayName = Data.localization.days[dayIndex];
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

function yearFromPath(path) {
    const match = path.match(/zile-libere-(\d{4})/);
    return match ? Number(match[1]) : null;
}

// data.js always carries exactly three full years (previous, current, next), so
// those are the only year pages that ever exist to link between. A year page links
// to the other two, never to itself; home (ownYear = null) links to all three,
// including the current year's page. Anchors spell out "Zile libere YYYY" so the
// link text itself describes the target page.
function buildYearLinks(currentYear, ownYear) {
    const links = [currentYear - 1, currentYear, currentYear + 1]
        .filter((year) => year !== ownYear)
        .map((year) => `<a href="/zile-libere-${year}/">Zile libere ${year}</a>`);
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

// Generates the title/description/stats sentence/table/JSON-LD for a given HTML
// entry from js/data.js at build time, so index.html and the per-year pages can
// never drift out of sync with the holiday list the way the hand-typed stats did.
//
// Canonical strategy: every page is self-canonical, permanently. Each year has one
// stable URL (/zile-libere-YYYY/) that keeps its ranking signals from one year to the
// next, instead of the current year's page canonicalizing to home and then flipping
// back when the annual update bumps currentYear. Home has its own target (the live
// "next day off" countdown) and links to all three year pages.
export function seoContent() {
    return {
        name: 'candeliber-seo-content',
        transformIndexHtml: {
            order: 'pre',
            handler(html, ctx) {
                const pageYear = yearFromPath(ctx.path);
                const isYearPage = pageYear !== null;
                const year = isYearPage ? pageYear : Data.currentYear;

                const canonicalUrl = isYearPage ? `${SITE_URL}/zile-libere-${year}/` : `${SITE_URL}/`;

                const h1 = `Zile libere ${year} în România`;
                const heading = `Lista completă a zilelor libere din ${year}`;

                const yearHollidays = getYearHollidays(Data, year);
                const { title, ogTitle, description } = buildMeta({
                    isYearPage,
                    year,
                    currentYear: Data.currentYear,
                    stats: computeYearStats(yearHollidays, year)
                });
                const displayHollidays = isYearPage ? yearHollidays : getDisplayHollidays(Data);
                const tableRows = buildTableRows(displayHollidays, { baseYear: year, suffixOtherYears: !isYearPage });
                const yearLinks = buildYearLinks(Data.currentYear, isYearPage ? year : null);
                // ISO dates for index.html's pre-paint work/fun script: the same two lists
                // DateUtil.getHolliday checks (this and next year - "today" can't be in the past one).
                const hollidayDates = JSON.stringify(
                    Data.hollidays.concat(Data.hollidays_future).map((holliday) => toIsoDate(holliday.date))
                );

                return html
                    .replaceAll('__TITLE__', title)
                    .replaceAll('__OG_TITLE__', ogTitle)
                    .replaceAll('__DESCRIPTION__', description)
                    .replaceAll('__CANONICAL_URL__', canonicalUrl)
                    .replaceAll('__OG_URL__', canonicalUrl)
                    .replaceAll('__H1__', h1)
                    .replaceAll('__HEADING__', heading)
                    .replaceAll('__STATS__', buildStatsSentence(yearHollidays, year))
                    .replaceAll('__TABLE_ROWS__', tableRows)
                    .replaceAll('__YEAR_LINKS__', yearLinks)
                    .replaceAll('__HOLLIDAY_DATES__', hollidayDates)
                    .replaceAll('__JSON_LD__', buildJsonLd(yearHollidays, year, canonicalUrl))
                    .replaceAll('__SCENE_WORK__', () => readPartial('scene-work.html'))
                    .replaceAll('__SCENE_FUN__', () => readPartial('scene-fun.html'))
                    .replaceAll('__VERSION__', pkg.version);
            }
        }
    };
}
