# Agent instructions

Rules for AI agents and contributors working in this repository. The design of the browser version is in [web/README.md](./web/README.md), the build order is in [implementation_plan.md](./implementation_plan.md), and open problems are in [implementation_plan_issues.md](./implementation_plan_issues.md).

## This repository is public

- **Never commit server details:** LAN addresses, SSH users or host names, the Jenkins address, file paths that reveal other sites, passwords, tokens or player data. Loopback addresses are fine. Skills read private values from files in the home directory (see [Private settings](./web/README.md#private-settings)).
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
- **Commit and push with command-line `git`, and open pull requests with the [create-pr skill](./.claude/skills/create-pr/SKILL.md).** Commit, push and merge only when asked.

## Skills

| Skill | Use it to |
|---|---|
| [create-pr](./.claude/skills/create-pr/SKILL.md) | Review, push and open a pull request, then wait for its tests |
| [review-and-fix](./.claude/skills/review-and-fix/SKILL.md) | Have a fresh reviewer check and fix local work before a push |
| [review-pr](./.claude/skills/review-pr/SKILL.md) | Review a pull request and post ranked comments |
| [review-security](./.claude/skills/review-security/SKILL.md) | Check accounts, saves, deployment and cheating |
| [review-concise](./.claude/skills/review-concise/SKILL.md) | Trim excess code |
| [check-pr-comments](./.claude/skills/check-pr-comments/SKILL.md) | Answer and fix review comments |
| [jenkins](./.claude/skills/jenkins/SKILL.md) | Deploy to dev, promote to prod, read a build |
| [ssh-docker](./.claude/skills/ssh-docker/SKILL.md) | Read container status and logs on the staging server |

## Code style

- **Plain JavaScript modules,** no TypeScript and no UI framework. Add a dependency only when it replaces real work, and say why in the pull request.
- **Rules stay free of graphics, network and storage.** They take the `io` object and a random source as arguments, so the same module runs in the browser, in tests and on the server.
- **Prefer declarative code where it fits,** and keep single-statement guards on one line.
- **Small, single-purpose functions.** Extract shared logic instead of repeating it.
- **Comments say why, not what.** Naming the original C++ function is a good reason for one.
- **Docs describe the current state only.** What changed belongs in Git history and the [blog](./blog/README.md).

## Server rules

- **SQL uses bind parameters only.**
- **The account comes from the session,** never from the path, query or body.
- **The server decides the date.** The browser's clock can be changed to get more hunts.
- **The app never knows its environment's name.** Behavior that differs is a named setting that defaults to off.
- **Never log** passwords, session tokens, cookies or whole saves.
- **Migrations** are numbered SQL files in `web/server/migrations`, safe to run twice, and work with the previous release, so a rollback needs no database change.

## Tests

- Run `npm test` in `web/` before every commit.
- **Every test protects a game rule, an access rule or a contract.** Don't test that a library works.
- Script the dice through the random source and pass the day in. Never sleep.
- **Agents don't run Docker locally.** Tests that need Postgres or the image run in the pull request checks.
