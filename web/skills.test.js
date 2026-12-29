import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url), at = path => new URL(path, root);

// Git on Windows checks a link out as a small text file unless told otherwise, and Claude then finds no skills.
test('.claude/skills links to .agents/skills', () => {
  for (const name of readdirSync(at('.agents/skills'))) {
    assert.ok(existsSync(at(`.claude/skills/${name}/SKILL.md`)), 'The .claude/skills link is broken. On Windows, turn on Developer Mode, then run these in web/: git config core.symlinks true; git restore ../.claude/skills');
  }
});
