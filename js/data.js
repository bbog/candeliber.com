export const Data = {

    // The year the static build's home page is built for. Bump it every January.
    // Shared code takes the year as an argument, so a server can pass today's year.
    currentYear: 2026,

    // When the pages' content last changed (holidays, texts or templates), for the
    // sitemap's lastmod. Change it with the content, not on every deploy.
    contentUpdated: '2026-11-30',

    // One full list per year, in date order. Years must be consecutive, and each one
    // needs its own zile-libere-YYYY/index.html (npm test checks both). Old years stay,
    // so their pages stay online. Read a year through getYearHollidays, which returns
    // null for a year that isn't here.
    hollidays: {
        2025: [
            {
                name: 'Anul Nou',
                date: '01/01/2025'
            },
            {
                name: 'Anul Nou',
                date: '02/01/2025'
            },
            {
                name: 'Bobotează',
                date: '06/01/2025'
            },
            {
                name: 'Sfântul Ioan Botezătorul',
                date: '07/01/2025'
            },
            {
                name: 'Ziua Unirii Principatelor Române',
                date: '24/01/2025'
            },
            {
                name: 'Vinerea Mare',
                date: '18/04/2025'
            },
            {
                name: 'Paștele',
                date: '20/04/2025'
            },
            {
                name: 'Paștele',
                date: '21/04/2025'
            },
            {
                name: 'Ziua Muncii',
                date: '01/05/2025'
            },
            {
                name: 'Ziua Copilului',
                date: '01/06/2025'
            },
            {
                name: 'Rusalii',
                date: '08/06/2025'
            },
            {
                name: 'Rusalii',
                date: '09/06/2025'
            },
            {
                name: 'Adormirea Maicii Domnului',
                date: '15/08/2025'
            },
            {
                name: 'Sfântul Andrei',
                date: '30/11/2025'
            },
            {
                name: 'Ziua Națională a României',
                date: '01/12/2025'
            },
            {
                name: 'Crăciunul',
                date: '25/12/2025'
            },
            {
                name: 'Crăciunul',
                date: '26/12/2025'
            }
        ],

        2026: [
            {
                name: 'Anul Nou',
                date: '01/01/2026'
            },
            {
                name: 'Anul Nou',
                date: '02/01/2026'
            },
            {
                name: 'Bobotează',
                date: '06/01/2026'
            },
            {
                name: 'Sfântul Ioan Botezătorul',
                date: '07/01/2026'
            },
            {
                name: 'Ziua Unirii Principatelor Române',
                date: '24/01/2026'
            },
            {
                name: 'Vinerea Mare',
                date: '10/04/2026'
            },
            {
                name: 'Paștele',
                date: '12/04/2026'
            },
            {
                name: 'Paștele',
                date: '13/04/2026'
            },
            {
                name: 'Ziua Muncii',
                date: '01/05/2026'
            },
            {
                name: 'Rusalii',
                date: '31/05/2026'
            },
            {
                name: 'Rusalii / Ziua Copilului',
                date: '01/06/2026'
            },
            {
                name: 'Adormirea Maicii Domnului',
                date: '15/08/2026'
            },
            {
                name: 'Sfântul Andrei',
                date: '30/11/2026'
            },
            {
                name: 'Ziua Națională a României',
                date: '01/12/2026'
            },
            {
                name: 'Crăciunul',
                date: '25/12/2026'
            },
            {
                name: 'Crăciunul',
                date: '26/12/2026'
            }
        ],

        2027: [
            {
                name: 'Anul Nou',
                date: '01/01/2027'
            },
            {
                name: 'Anul Nou',
                date: '02/01/2027'
            },
            {
                name: 'Bobotează',
                date: '06/01/2027'
            },
            {
                name: 'Sfântul Ioan Botezătorul',
                date: '07/01/2027'
            },
            {
                name: 'Ziua Unirii Principatelor Române',
                date: '24/01/2027'
            },
            {
                name: 'Vinerea Mare',
                date: '30/04/2027'
            },
            {
                name: 'Ziua Muncii',
                date: '01/05/2027'
            },
            {
                name: 'Paștele',
                date: '02/05/2027'
            },
            {
                name: 'Paștele',
                date: '03/05/2027'
            },
            {
                name: 'Ziua Copilului',
                date: '01/06/2027'
            },
            {
                name: 'Rusalii',
                date: '20/06/2027'
            },
            {
                name: 'Rusalii',
                date: '21/06/2027'
            },
            {
                name: 'Adormirea Maicii Domnului',
                date: '15/08/2027'
            },
            {
                name: 'Sfântul Andrei',
                date: '30/11/2027'
            },
            {
                name: 'Ziua Națională a României',
                date: '01/12/2027'
            },
            {
                name: 'Crăciunul',
                date: '25/12/2027'
            },
            {
                name: 'Crăciunul',
                date: '26/12/2027'
            }
        ],

        2028: [
            {
                name: 'Anul Nou',
                date: '01/01/2028'
            },
            {
                name: 'Anul Nou',
                date: '02/01/2028'
            },
            {
                name: 'Bobotează',
                date: '06/01/2028'
            },
            {
                name: 'Sfântul Ioan Botezătorul',
                date: '07/01/2028'
            },
            {
                name: 'Ziua Unirii Principatelor Române',
                date: '24/01/2028'
            },
            {
                name: 'Vinerea Mare',
                date: '14/04/2028'
            },
            {
                name: 'Paștele',
                date: '16/04/2028'
            },
            {
                name: 'Paștele',
                date: '17/04/2028'
            },
            {
                name: 'Ziua Muncii',
                date: '01/05/2028'
            },
            {
                name: 'Ziua Copilului',
                date: '01/06/2028'
            },
            {
                name: 'Rusalii',
                date: '04/06/2028'
            },
            {
                name: 'Rusalii',
                date: '05/06/2028'
            },
            {
                name: 'Adormirea Maicii Domnului',
                date: '15/08/2028'
            },
            {
                name: 'Sfântul Andrei',
                date: '30/11/2028'
            },
            {
                name: 'Ziua Națională a României',
                date: '01/12/2028'
            },
            {
                name: 'Crăciunul',
                date: '25/12/2028'
            },
            {
                name: 'Crăciunul',
                date: '26/12/2028'
            }
        ]
    },

    localization: {
        days: ['duminică', 'luni', 'marți', 'miercuri', 'joi', 'vineri', 'sâmbătă'],
        shortDays: ['Dum', 'Lun', 'Mar', 'Mie', 'Joi', 'Vin', 'Sâm'],
        months: [
            'Ianuarie', 'Februarie', 'Martie', 'Aprilie', 'Mai', 'Iunie',
            'Iulie', 'August', 'Septembrie', 'Octombrie', 'Noiembrie', 'Decembrie'
        ]
    },

    // The header badge labels, picked by getBadge in day-content.js: a work day, a
    // holiday (`{name}` is replaced with today's holiday name; this wins over the
    // weekend label when a holiday falls on a weekend), or a plain weekend.
    messages: {
        work_state: 'Nu azi, azi se lucrează',
        holliday_state: 'Azi e liber, e {name}!',
        weekend_state: 'Azi e liber, e weekend, woohoo!'
    }
};
