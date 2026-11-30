import { readFileSync } from 'node:fs';
import { getYears } from '../js/holiday-stats.js';

// Reads every template once, at startup, so a missing one stops the server from
// starting. `directory` is a file: URL ending in a slash.
export function loadTemplates(data, directory) {
    const read = (path) => readFileSync(new URL(path, directory), 'utf8');
    return {
        home: read('index.html'),
        notFound: read('404.html'),
        years: Object.fromEntries(getYears(data).map((year) => [year, read(`zile-libere-${year}/index.html`)]))
    };
}
