---
name: add-monster
description: Turn a one-line idea into a playable monster, by writing and balancing one file in web/monsters. Use when asked to add, invent, change or rebalance a monster.
argument-hint: "<the monster's name or a one-line idea>"
---

# Add a monster

A monster is one file in `web/monsters/`. Read [Monsters](../../../web/README.md#monsters) for what it holds. Nothing else needs to change for it to appear in the game.

## 1. Write the file

- In `web/`, run `npm run monster -- "<Name>"`. It writes a file with every field, its usual range and empty text.
- **Stats:** start from the original monster closest to the idea, in `web/forest-data.js`. The comments in the new file give the originals' ranges.
- **Text:** write in the original's voice: second person, present tense, one or two short sentences, a dry joke now and then. Give three different hits and three different misses. Everything that matters is in the text, because a player or an AI may see only that.
- **Where:** new players are at skill level 1, so a monster that can kill them starts at level 2. Each original has a weight of 10. Use 5 or less unless asked for a common one.
- **Look:** use `beast` or `person` with colors and features, all listed in `web/monster-check.js`. Only when neither can suggest the idea, write a model in `web/models/<name>.js` as a list of parts like the ones there, facing +x, and name it with `look: { model: '<name>' }`.

Don't use a real person or a character someone else owns. The originals' names stay, but new ones aren't added. Never edit the stats or text of an original.

## 2. Check it

- `npm test` names the file and field of anything missing or out of range.
- `npm run monsters -- --no-open` writes `web/monsters.html`, with each monster's picture, how often it is met and how often a plain player beats it. Open it and look at the new one. At the lowest level that meets it, a plain player should win about as often as against the originals around it, unless the idea is a monster to run from.
- `npm run build`, then open `hayward_modern.html` and hunt until it appears. To meet it sooner, raise its weight to 100 for the test, then set it back and build again.

## 3. Report

Give its stats, where it appears, how often a plain player beats it at two or three levels, and a picture of it if you can take one. Say what you tried.
