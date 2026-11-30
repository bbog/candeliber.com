import { Data } from '../js/data.js';

// The real data, but always ending in 2028 and last updated on 2026-11-30, so tests of
// what happens when the data runs out still work after new years are added.
export const fixedData = {
    ...Data,
    contentUpdated: '2026-11-30',
    hollidays: Object.fromEntries([2025, 2026, 2027, 2028].map((year) => [year, Data.hollidays[year]]))
};
