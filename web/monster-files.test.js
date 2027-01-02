// Doesn't import monsters.js, directly or not: building the list throws on a badly shaped file before its problem can be named.
import test from 'node:test';
import assert from 'node:assert/strict';
import files from './monsters/all.js';
import { check } from './monster-check.js';

for (const [file, monster] of Object.entries(files)) test(`web/monsters/${file}.js`, () => {
  const problems = check(monster); if (problems.length) assert.fail(problems.map(p => `web/monsters/${file}.js: ${p}`).join('\n'));
});
