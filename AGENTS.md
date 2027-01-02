# Agent instructions

Rules for AI agents and contributors working in this repository. The design of the browser version is in [web/README.md](./web/README.md), its database schema is in [web/DATABASE.md](./web/DATABASE.md), the quest is in [web/STORYLINE.md](./web/STORYLINE.md), the build order is in [implementation_plan.md](./implementation_plan.md), and open problems are in [implementation_plan_issues.md](./implementation_plan_issues.md).

## This repository is public

- **Never commit server details:** LAN addresses, SSH users, the server's own host names, the Jenkins address, file paths that reveal other sites, passwords, tokens or player data. The game's addresses, loopback addresses and `/srv/fk` are fine. Skills read private values from files in the home directory (see [Private settings](./web/README.md#private-settings)).
- The same applies to pull requests, comments and CI logs, which anyone can read.

## The original game

- **The C++ source and data files are the requirements.** Rules, prices, odds and dialogue are ported from them, typos included. Name the C++ function a ported rule comes from.
- **Never edit the original files** (`*.cpp`, `*.dat`, `*.asc`, `ans`, `hayward`). Everything new goes in `web/`, `deploy/`, `scripts/`, `blog/` or the docs.
- A deliberate difference from the original is listed in [web/README.md](./web/README.md#how-close-it-is-to-the-original).

## Working through the plan

- Take the next step in [implementation_plan.md](./implementation_plan.md) unless asked for another. Read its linked design first.
- Mark a step **Started** or **Done** in the change that does the work. **Done** means its *Done when* line was checked, not only that the code exists.
- A new problem goes in [implementation_plan_issues.md](./implementation_plan_issues.md) before it is worked around. A solved one is deleted there in the same change.
- A major decision or milestone gets a brief entry under the current week in [blog/README.md](./blog/README.md), in the same change. Say what was verified, and keep plans apart from finished work. Routine changes need no entry.
- Steps marked **(Nathan)** need access or a decision only the owner has. Prepare what they need, then ask.

## Git workflow

- **Branch from `master`,** named `<type>/<short-kebab-case-topic>`, such as `feat/player-saves` or `docs/server-plan`.
- **Commit subjects and pull request titles are Conventional Commits:** `type(scope): summary`, scope optional.
- **Commits an agent helped write credit it with a `Co-Authored-By` trailer** as the last line, naming the model that did the work, such as `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`. Pull request descriptions also include a `Model` section.
- **Commit and push with command-line `git`, and open pull requests with the [create-pr skill](./.agents/skills/create-pr/SKILL.md).** Commit, push and merge only when asked.

## Skills

The skills are in `.agents/skills`, which Codex and Antigravity read. `.claude/skills` is a link to that folder, for Claude. Edit them only in `.agents/skills`, and word them for any agent. A clone on Windows needs [one setting](./web/README.md#working-on-it) for the link to work.

| Skill | Use it to |
|---|---|
| [create-pr](./.agents/skills/create-pr/SKILL.md) | Review, push and open a pull request, then wait for its tests |
| [review-and-fix](./.agents/skills/review-and-fix/SKILL.md) | Have a fresh reviewer check and fix local work before a push |
| [review-pr](./.agents/skills/review-pr/SKILL.md) | Review a pull request and post ranked comments |
| [review-security](./.agents/skills/review-security/SKILL.md) | Check accounts, saves, deployment and cheating |
| [review-concise](./.agents/skills/review-concise/SKILL.md) | Trim excess code |
| [check-pr-comments](./.agents/skills/check-pr-comments/SKILL.md) | Answer and fix review comments |
| [add-monster](./.agents/skills/add-monster/SKILL.md) | Turn a one-line idea into a playable monster |
| [jenkins](./.agents/skills/jenkins/SKILL.md) | Run pull request tests, deploy to dev, promote to prod, read a build |
| [ssh-docker](./.agents/skills/ssh-docker/SKILL.md) | Read container status and logs on the staging server |

## Code style

- **Plain JavaScript modules,** no TypeScript and no UI framework. Add a dependency only when it replaces real work, and say why in the pull request.
- **Rules stay free of graphics, network and storage.** They take the `io` object and a random source as arguments, so the same module runs on the server and in tests.
- **Describe things as data, and keep the code that reads it small.** Buildings, rooms, monsters, menus, prices and attacks are lists or objects.
- **Build values with `map`, `filter` and similar,** not by changing a variable in a loop.
- **Loops are fine for steps that must happen in order,** such as fight rounds, migrations and animation frames.
- **Keep single-statement guards on one line.**
- **Small, single-purpose functions.** Extract shared logic instead of repeating it (DRY), and split a module that grows several responsibilities.
- **Comments say why, not what.** Naming the original C++ function is a good reason for one.
- **Docs describe the current state only.** What changed belongs in Git history and the [blog](./blog/README.md).

## Server rules

- **One address for game actions.** Everything the page or an AI does goes through `POST /api` as an [action](./web/README.md#game-actions). Add an action only when `look` and `choose` can't do it, and a new address only when something outside the game must call it.
- **Keep the [layers](./web/README.md#code-layout) apart:** `http`, `actions`, `services`, `db`. SQL lives only in `db`, and an action holds no logic.
- **On the page, only `web/api.js` makes requests.**
- **Errors have a fixed code,** listed in one file. Throw one and let it reach the handler in `http/`, which logs it once. Never catch, log and throw again.
- **What belongs to someone else is "not found".** Never answer in a way that confirms it exists.
- **Time comes from the clock passed in,** never from `Date.now()` or `new Date()` inside a service or rule.
- **SQL uses bind parameters only.**
- **The account comes from the session,** never from the path, query or body.
- **A shard keeps its numbers.** Rules read prices, points and monster strengths from the shard, never straight from a constant. A deploy may add a number a shard lacks, but never change one it has.
- **The storyline draw is secret.** Never send it, log it or put it in an error.
- **Everything other players could notice goes through one function,** so a live connection can be added later.
- **Leaving never ends a fight.** No timeout, sign-out or deploy may end one. The nightly reset settles it by attacking until someone falls, and never runs, defends or uses magic for the player.
- **Text alone is enough to play.** Anything that matters is in a `say` event or a choice, never only in an animation.
- **Owner tasks are admin commands,** not web endpoints. Agents run one on prod only when asked.
- **The server decides the date.** The browser's clock can be changed to get more hunts.
- **The app never knows its environment's name.** Behavior that differs is a named setting that defaults to off.
- **Never log** passwords, session tokens, play keys, Google's answers, cookies or whole saves. Log IDs and the action's name, not whole objects.
- **Migrations** are numbered SQL files in `web/server/migrations`, safe to run again after failing partway, because MySQL can't undo table changes, and work with the previous release, so a rollback needs no database change. A migration updates [web/DATABASE.md](./web/DATABASE.md) in the same change.

## Tests

- Run `npm test` in `web/` before every commit.
- **Test access rules well.** Every game action and address gets tests that a signed-out caller, another account and a revoked play key are refused, written as one table of cases that a new action must join. Use [test accounts](./web/README.md#test-accounts), one per role.
- **Don't lock down game rules.** Until the full storyline exists and the direction is reassessed (Phase 5 step 1 of the [plan](./implementation_plan.md)), test only the game's constants, such as prices, odds and monster data. Don't add tests for how fights, places or the storyline play out. Keep the tests that already exist.
- Don't test that a library works.
- **Try it instead.** Check a change by playing it, and say in the pull request what you tried.
- Script the dice through the random source and pass the day in. Never sleep.
- **Agents don't run Docker locally.** Tests that need MySQL or the image run in the pull request checks.
