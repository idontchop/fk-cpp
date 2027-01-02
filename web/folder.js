// Every module in a folder, by file name, so adding one is enough. For Node; bundle.js lists them at build time for the browser.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const filesIn = folder => readdirSync(folder).filter(f => f.endsWith('.js') && f !== 'all.js').map(f => f.slice(0, -3)).sort();
export const loadFolder = async folder => Object.fromEntries(await Promise.all(filesIn(folder).map(async f => [f, (await import(pathToFileURL(join(folder, f + '.js')))).default])));
