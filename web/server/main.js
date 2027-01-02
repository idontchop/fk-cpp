// Starts the web server. Run with: npm start
import { existsSync } from 'node:fs';
import { buildApp } from './http/app.js';
import { clock } from './clock.js';
import { readConfig } from './config.js';
import { openDatabase } from './db/database.js';

const config = readConfig(process.env), page = new URL('../public/', import.meta.url);
if (!existsSync(new URL('index.html', page))) throw new Error('web/public is missing. Run: npm run build');

const app = buildApp({ commit: config.commit, page, clock, openDatabase: log => openDatabase(config.database, log) });
// Docker and Ctrl+C: finish what is being answered, close the database, then stop.
for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => app.close());
await app.listen({ host: config.host, port: config.port });
