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
- **Test access, not game rules.** Access rules get automated tests. Game rules stay free to change, with only their constants checked. Any other *Done when* line is checked by trying it, on dev once dev exists. See [Tests](./web/README.md#tests).
- **(Nathan)** marks work that needs the owner's access or decision.

## Browser game

1. **Hayward in 3D. Done.** The town can be walked around, and each place has its original letter.
2. **Tavern. Done.** Meals, drinks, conversation, the bartender and the farmers, with tests.
3. **Forest. Done.** Hunting, combat, magic, death and the hidden places, with tests.
4. **Easy monsters. Done.** Adding a monster means adding one file. It doesn't depend on the server, so it can be built at any time, and it is best done before another place needs monsters. See [Monsters](./web/README.md#monsters).
   - Give every monster a file in `web/monsters/`, and move the 15 originals over. Their stats and text still come from the `.dat` files.
   - Replace the fixed picks in `meet()` with each monster's own list of where it appears.
   - Add `npm run monster -- "Cave Troll"`, which writes a new file to fill in, and `npm run monsters`, which opens a page showing every monster with its stats and how often a player of each skill level beats it.
   - Write an `add-monster` skill, so an agent can go from a one-line idea to a playable monster.
   - **Done when:** the original 15 keep their stats, text and odds, a new monster appears in the forest after adding only its file, one with no look of its own still shows up, and `npm test` names the file and field when something is missing or out of range.

## Foundation: dev and prod on the staging server

Ends with two addresses that each serve the game from their own web server and database. Nobody can sign in yet.

1. **Server skeleton. Done.** Add `web/server/` with Fastify. It serves the built game at `/` and answers `GET /api/health` with the commit it was built from and whether the database answers. Set up the [code layout](./web/README.md#code-layout), the clock, and the one error handler. Port, database address and commit come from environment variables, and the database password from a file. The build also writes the page the server hosts. The offline `hayward_modern.html` stays until sign-in replaces it. See [Server](./web/README.md#server).
   - **Done when:** `npm start` serves the playable game, `/api/health` reports a missing database without crashing, and the offline file still works.
2. **Database roles and migrations. Done.** [`deploy/create-databases.sql`](./deploy/create-databases.sql) creates each environment's MySQL database and logins. Add the migration runner and the whole [database schema](./web/DATABASE.md), including the tables only later phases fill. Migrations run as the `_owner` login, and the app uses one that can only read and write rows. See [Database](./web/README.md#database).
   - **Done when:** a second run changes nothing, a migration that failed partway exits with an error and finishes when run again, `fk_dv` can't create or drop a table, and `fk_dv_read` can read every table but change nothing, including tables a later migration adds. A new character and one with every value at its limit come back from the database unchanged, impossible values are refused, and every field the original stored is either in the schema or in its [Left out](./web/DATABASE.md#left-out) list.
3. **Web server image and Compose file. Started.** The files are written, and `scripts/check-stack.sh` checks the line below. It needs Docker, and runs for the first time in step 4. Write `deploy/Dockerfile` for the server and the built game, and `deploy/compose.yaml` with `migrate` and `web`, which reach the server's MySQL. The tests add a throwaway MySQL container. Set `*.sh text eol=lf` in `.gitattributes`, or scripts checked out on Windows won't start. See [Containers](./web/README.md#containers).
   - **Done when:** the stack starts on an empty database, replacing `web` keeps the data, a failed migration keeps the new `web` from starting, `web` stops cleanly within its timeout, and `web` is published only on the loopback address the environment sets.
4. **Checks on pull requests. Started.** `deploy/jenkins/Jenkinsfile.verify` runs `scripts/verify.sh`. That runs `npm test` with a throwaway MySQL 8.0, so the database tests aren't skipped, checks that `hayward_modern.html` matches its source, and runs `scripts/check-stack.sh`, which builds the image and runs step 3's checks on the Compose stack. It posts the result as one pull request comment. See [Tests](./web/README.md#tests).
   - **(Nathan)** Create the `fk-verify` multibranch job with fork pull requests turned off, a GitHub token that can write commit statuses and pull request comments here, and the Compose and buildx plugins for Docker on the worker.
   - **Done when:** a failing test turns the pull request red with a comment naming it, and a pull request from a fork isn't built.
5. **Build and deploy scripts. Started.** `scripts/build-deploy-image.sh` builds and pushes the image. `scripts/deploy-compose.sh dv|prod`, with `deploy/.env.dv` and `deploy/.env.prod`, deploys it by digest and runs smoke checks through Apache. It runs the new `migrate` by itself first, because Compose may take the old `web` down before a migration fails. See [Deploying](./web/README.md#deploying).
   - **Done when:** building a commit twice reuses its image, and the deploy script refuses an unknown environment, a wrong host name or bind address, a missing password file or an image without a digest, and prints the last 100 log lines of each container on failure.
6. **Deploy pipelines. Started.** `Jenkinsfile` for `fk-dv` builds, pushes and deploys a branch. `deploy/jenkins/Jenkinsfile.prod` for `fk-prod` promotes a green `master` build of `fk-dv`. See [Deploying](./web/README.md#deploying).
   - **Done when:** both files are merged, and `fk-prod` refuses a branch build and a failed build.
7. **Prepare the staging server. (Nathan)**
   - public DNS records at Directnic that point `farmersandkings.com` and `www.farmersandkings.com` at the server, replacing the registrar's parking page
   - `dv.farmersandkings.com` mapped to the server on the home network only
   - certbot certificates, with automatic renewal tested, for `farmersandkings.com`, `www.farmersandkings.com` and `dv.farmersandkings.com`, and an Apache virtual host for each environment that proxies to its [loopback address](./web/README.md#environments) and sets `X-Forwarded-For` itself. Prod's allows only the home network for now, and the server itself, for the deploy's smoke checks
   - containers able to [reach MySQL](./implementation_plan_issues.md#assumptions-to-confirm)
   - the database passwords that `deploy/create-databases.sql` printed, as files in `/srv/fk/<env>/secrets` that [the containers can read](./web/README.md#containers)
   - a Google sign-in client for each environment, with its secret in the same folder
   - the `fk-dv` and `fk-prod` Jenkins jobs, with the script paths in [Deploying](./web/README.md#deploying)
   - the read-only `fk-docker` wrapper that the [ssh-docker skill](./.agents/skills/ssh-docker/SKILL.md) uses
   - the [private settings](./web/README.md#private-settings) file on the development machine
   - **Done when:** the jenkins and ssh-docker skills pass their access checks.
8. **Dev is live.** Run `fk-dv` from `master`.
   - **Done when:** the smoke checks pass, the game plays at `https://dv.farmersandkings.com`, and a second deploy keeps the data. **(Nathan)** DBeaver on the Windows machine [connects through SSH](./web/README.md#connecting-with-dbeaver) and shows dev's tables.
9. **Backups.** Check that the staging server's daily backup, which saves every database in its MySQL, includes both environments. Write down the restore steps. See [Backups](./web/README.md#backups).
   - **Done when:** a backup of dev has been restored into an empty database and its rows match.
10. **Prod is live.** Promote the verified dev build with `fk-prod`.
    - **Done when:** the smoke checks pass at `https://farmersandkings.com` from the home network, dev and prod run the same `web` image digest, and a row written on dev doesn't appear on prod.

## Phase 1: accounts and saved progress

Ends with a player signing in on two devices and finding the same character. The rules run only on the server, so an edited page can't give anyone gold.

1. **Accounts and sessions.** Sign in with Google and sign out, and add the dev-only endpoint for [test accounts](./web/README.md#test-accounts). Build `POST /api` with its list of [actions](./web/README.md#game-actions), starting with `signout`. See [Accounts](./web/README.md#accounts).
   - **Done when:** the same Google account always reaches the same game account, a changed or reused sign-in answer is refused, signing out ends the session, and the database holds no email address or name from Google. Tests show that `POST /api/test-accounts` creates and reuses an account when turned on and answers `404` when off, and the deploy script refuses the setting for prod. The access tests cover every action in the list by themselves, so one added without a rule fails.
2. **Shards.** Open the preview shard with its copy of the game's numbers, and give each account one character per shard. Add the first [admin command](./web/README.md#running-the-game), which opens a shard. See [Shards](./web/README.md#shards).
   - **Done when:** one account has characters in two shards with separate turns, changing a price in the code affects only a shard opened afterwards, and a number new to the code is added to the shards already open.
3. **Play by request.** The server runs the rules and stores each character. A player, or their AI, asks what is happening and answers with one of the choices offered. The rule modules already talk only through `io`, so they move without being rewritten, except that they read their numbers from the shard. Settle the event list first, because the page, AIs and replays all depend on it. See [Play by request](./web/README.md#play-by-request).
   - **Done when:** the browser sends choices and never results, a fight continues after the server restarts, and neither a dropped connection nor a repeated request can undo a loss or use a turn twice. Tests show that one account can't see or play another's character, the nightly update follows the server's date, and death ends the day. A fight left halfway can be resumed until the reset, blocks everything else that character could do, and survives a deploy that changes the rules. The [reset](./web/README.md#the-nightly-reset) settles it by attacking only, before the new day's updates, and every answer says how long is left until then. A reset missed while the server was down is caught up at startup, and running it twice changes nothing.
4. **Sign-in in the game.** A start screen to sign in and choose a shard. The 3D page plays through the server, with the scenes and animations it has today. Then remove the offline file, the browser's own saves and *skip to the next day*. See [Saves](./web/README.md#saves).
   - **Done when:** a character made on one device continues on another, two open tabs can't both use the same turn, and the game says so when the server can't be reached. A page left untouched starts the countdown 20 minutes before the reset, warns a player who is in a fight, and shows how the fight ended. A page open during a deploy reloads itself and returns to the same moment.

## Phase 2: playing by AI

Ends with a player's own AI taking their daily turns without opening the site.

1. **Play keys.** A signed-in player can create, name and revoke keys that play their characters and do nothing else. See [Playing with an AI](./web/README.md#playing-with-an-ai).
   - **Done when:** tests show a key can't change the account, make other keys or play another account's character, and a revoked key stops at once.
2. **Connect an AI.** An MCP server at `/mcp`, and a "Play with an AI" page with setup steps and an example prompt. Decide B9 first.
   - **Done when:** an AI that has only the page's instructions plays a full day's turns in the shard it was told to, and is told plainly when none are left.
3. **While you were away.** A journal of what the character did, shown at the next visit, with the turns an AI played marked.
   - **Done when:** the journal matches a day played by AI, including a death.

## Phase 3: the rest of Hayward

The [database](./web/DATABASE.md) already has the columns these places need. Ends with Hayward complete and open to the public as a preview shard. Each step ports one or more places with their rules, dialogue and scene. It is done when both a person and an AI can play it on dev.

1. **Weapons and Armour.** Gear makes Defend useful and ends the instant death from spears.
2. **Training Hall.** Spends training points and gold on strength and dexterity.
3. **Character creation.** The original questions replace the fixed "Powerful" player.
4. **Market and Beach.** Selling skins, and fishing.
5. **Farms and Fields.**
6. **Inn and Stables.**
7. **Guild Hall.**
8. **Docks.** Travel stays closed until there is another town.
9. **Open the preview shard. (Nathan)** Remove the home-network limit from prod's virtual host, and say clearly in the game that this shard is a preview of Hayward with no king.
   - **Done when:** someone outside the home network has signed in, played and come back to the same character.

## Phase 4: traces of other players

Players notice each other without being online together. Text written by one player will be read by other players' AIs, so every step here follows the [rules for player text](./web/README.md#playing-with-an-ai). The [tables](./web/DATABASE.md#words) already exist. See [Other players](./web/README.md#other-players).

1. **Shared tavern talk.** The bar conversation is shared within a shard, as on the BBS, with a way to report remarks, and admin commands to list reports and hide a remark.
2. **Player list, ranking and titles,** with a mark on characters played by AI.
3. **News and mail.** The daily log, letters and sent coins.

## Phase 5: the king's quest

Ends with the first shard that can be won. This phase is an outline. Its steps are detailed after the first one.

1. **Design the full storyline and reassess the direction. (Nathan)** The original quest is [mapped](./web/STORYLINE.md). Decide whether Guardian becomes a final battle, outline the 3 or 4 [paths](./web/README.md#storyline) with the original as the first, and decide what to test automatically from here on.
   - **Done when:** every path is written down step by step with what varies in it, and this phase has its real steps.
2. **The other towns,** with their monsters and characters.
3. **Quest paths.** The paths, the pool of places, tellers and riddles, the secret draw, the check that a shard is winnable, and a command to add a surprise. See [Storyline](./web/README.md#storyline).
   - **Done when:** each path has been played to the king, the check refuses a shard whose clue comes after it is needed, and two shards in a row follow different paths.
4. **Rebalance** prices, points and monster strengths, using what the preview shard showed.
5. **Defeat the king.** The gem and [its return](./web/STORYLINE.md#the-gem-returns), the ending, the title, the opening of the next shard, and "the king is already dead" in older ones.
6. **Open the first race. (Nathan)**

## Not scheduled

- Fights between players.
- Seeing other players live in the 3D world, with chat.
- The original add-ons.
- The [thief option](./web/README.md#ideas-for-later).
