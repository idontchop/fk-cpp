# Implementation plan

The order the browser version of Farmers and Kings is built in, and how far it has got. A step says what to build and links to [web/README.md](./web/README.md) for the design. Open problems are in [implementation_plan_issues.md](./implementation_plan_issues.md).

> **Keep this file current.**
>
> - Steps are in build order, and each thing to build appears in one step only.
> - A step is marked **Done** or **Started**. A step with no mark is not started. Change the mark in the change that does the work.
> - Design decisions go in web/README.md, not here. A step that changes the design updates it in the same change.

## Rules for every step

- **The original C++ is the requirement.** See [AGENTS.md](./AGENTS.md#the-original-game).
- **Dev first.** Nothing reaches prod that didn't run on dev, and prod gets the same image, not a rebuild.
- **Nothing private in this public repository.** See [AGENTS.md](./AGENTS.md#this-repository-is-public).
- **(Nathan)** marks work that needs the owner's access or decision.

## Browser game

1. **Hayward in 3D. Done.** The town can be walked around, and each place has its original letter.
2. **Tavern. Done.** Meals, drinks, conversation, the bartender and the farmers, with tests.
3. **Forest. Done.** Hunting, combat, magic, death and the hidden places, with tests.

## Foundation: dev and prod on the staging server

Ends with two addresses that each serve the game from their own web server and Postgres containers. Nobody can sign in yet.

1. **Server skeleton.** Add `web/server/` with Fastify. It serves the built game at `/` and answers `GET /api/health` with the commit it was built from and whether the database answers. Port, database address and commit come from environment variables, and the database password from a file. Split the build so it writes both the offline `hayward_modern.html` and the page the server hosts. See [Server](./web/README.md#server).
   - **Done when:** `npm start` serves the playable game, `/api/health` reports a missing database without crashing, and the offline file still works.
2. **Database roles and migrations.** Add the script that creates the `fk_owner` and `fk` logins on an empty database, the migration runner and a first migration. Migrations run as `fk_owner`, and the app connects as `fk`, which can only read and write rows. See [Database](./web/README.md#database).
   - **Done when:** a second run changes nothing, a failed migration exits with an error, and `fk` can't create or drop a table.
3. **Web server image and Compose file.** Write `deploy/Dockerfile` for the server and the built game, and `deploy/compose.yaml` with `postgres`, `migrate` and `web`. Set `*.sh text eol=lf` in `.gitattributes`, or scripts checked out on Windows won't start. See [Containers](./web/README.md#containers).
   - **Done when:** the stack starts on an empty volume, replacing `web` leaves Postgres running with its data, a failed migration keeps the new `web` from starting, `web` stops cleanly within its timeout, and only `web` has a published port.
4. **Checks on pull requests.** A GitHub Actions workflow named `verify` runs `npm test`, checks that `hayward_modern.html` matches its source, builds the image and runs step 3's checks on the Compose stack. See [Tests](./web/README.md#tests).
   - **Done when:** a failing test blocks the check, and the workflow holds no secrets and only a read-only token.
5. **Deploy script.** `deploy/.env.dv`, `deploy/.env.prod`, and `scripts/deploy.sh dv|prod`, which deploys an image by digest and runs smoke checks through the public address. See [Environments](./web/README.md#environments).
   - **Done when:** the script refuses an unknown environment, a wrong bind address, a missing password file or an image without a digest, and prints the last 100 log lines of each container on failure.
6. **Jenkins pipelines.** `Jenkinsfile` for `fk-dv` builds, pushes and deploys a branch. `deploy/Jenkinsfile.prod` for `fk-prod` promotes a green `master` build of `fk-dv`. See [Deploying](./web/README.md#deploying).
   - **Done when:** both files are merged, and `fk-prod` refuses a branch build and a failed build.
7. **Prepare the staging server. (Nathan)** Decide the host names (B1) first. Then:
   - DNS names and certificates for both environments, and an Apache virtual host for each that proxies to its [loopback address](./web/README.md#environments) and sets `X-Forwarded-For` itself
   - the database password files for each environment, different in dev and prod
   - the `fk-dv` and `fk-prod` Jenkins jobs
   - the read-only `fk-docker` wrapper that the [ssh-docker skill](./.claude/skills/ssh-docker/SKILL.md) uses
   - the [private settings](./web/README.md#private-settings) file on the development machine
   - **Done when:** the jenkins and ssh-docker skills pass their access checks.
8. **Dev is live.** Run `fk-dv` from `master`.
   - **Done when:** the smoke checks pass, the game plays at the dev address, and a second deploy doesn't restart Postgres.
9. **Backups.** Add both environments to the staging server's daily backup with `pg_dump`, and write down the restore steps. See [Backups](./web/README.md#backups).
   - **Done when:** a backup of dev has been restored into an empty Postgres container and its rows match.
10. **Prod is live.** Promote the verified dev build with `fk-prod`.
    - **Done when:** the smoke checks pass on prod, dev and prod run the same `web` image digest, and a row written on dev doesn't appear on prod.

## Phase 1: accounts and saved progress

Ends with a player signing in on two devices and finding the same character. The rules still run in the browser, so a determined player can cheat, but only in their own game.

1. **Accounts and sessions.** Register, sign in and sign out with a name and password. Decide B2 and B3 first. See [Accounts](./web/README.md#accounts).
   - **Done when:** tests show that a wrong name and a wrong password get the same answer, repeated attempts are limited, signing out ends the session, and names differing only in case can't both exist.
2. **Saves.** `GET` and `PUT /api/player` store one character per account. The server supplies the day, and refuses a save that is malformed, too large or older than the stored one. See [Saves](./web/README.md#saves).
   - **Done when:** tests show one account can't read or write another's save, a stale tab can't overwrite newer progress, and the nightly update follows the server's date.
3. **Sign-in in the game.** A start screen to register, sign in or play as a guest. Saving moves behind one small module that uses the server when signed in and the browser otherwise. A guest's character can be carried into a new account once.
   - **Done when:** a character made on one device continues on another, the game says so when a save fails and tries again, and the offline file plays without a sign-in.
4. **Open prod to players. (Nathan)** Settle who can reach it (B4) and the real names in the monster data (B5), then share the address.
   - **Done when:** someone outside the home network has registered, played and come back to the same character.

## Phase 2: the rest of Hayward

Each step ports one or more places with their rules, dialogue, scene and tests, and is playable on dev when done.

1. **Weapons and Armour.** Gear makes Defend useful and ends the instant death from spears.
2. **Training Hall.** Spends training points and gold on strength and dexterity.
3. **Character creation.** The original questions replace the fixed "Powerful" player.
4. **Market and Beach.** Selling skins, and fishing.
5. **Farms and Fields.**
6. **Inn and Stables.**
7. **Guild Hall.**
8. **Docks.** Travel stays closed until there is another town.

## Phase 3: rules on the server

Needed before players can affect each other, because a browser can be made to send any save.

1. **Play sessions.** The server runs the rules and sends the browser what to show and which choices it has. The rule modules already talk only through `io`, so they move without being rewritten. Decide B6 first.
   - **Done when:** the browser sends choices, never results, and a dropped connection can't undo a loss.
2. **Retire browser saves.** `PUT /api/player` is removed. Decide what happens to characters saved before this (B7).

## Phase 4: other players

1. **Shared tavern talk.** The bar conversation is shared between players, as on the BBS, with a way to report and remove remarks.
2. **Player list and rankings.**
3. **Mail.**
4. **Player fights.**

## Not scheduled

- The other towns and their monsters.
- The original add-ons.
