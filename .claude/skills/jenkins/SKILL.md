---
name: jenkins
description: Test and deploy this project with Jenkins and read its builds (the fk-verify, fk-dv and fk-prod jobs) through the API. Use after pushing to a branch with an open pull request, to run its tests and fix failures; when asked to deploy or rebuild dev, promote to prod or roll back; to read a build's log or failure; or to find out what is running.
argument-hint: "[verify | status | build fk-dv [branch] | promote <build number> | log <job> [build number]]"
---

# Jenkins

Tests and deploys the game as described in [Deploying](../../../web/README.md#deploying). `fk-verify` exists once Foundation step 4 of the [plan](../../../implementation_plan.md) is done, and the deploy jobs after steps 6 and 7. If the access check below finds no job, say so and stop.

| Job | Does | Starts with |
|---|---|---|
| `fk-verify` | Tests `master` and pull requests from this repository, and reports to GitHub | Itself, by polling GitHub. To scan now: `POST /job/fk-verify/build?delay=0` |
| `fk-dv` | Builds a branch's image, deploys it to dev, runs smoke checks | `POST /job/fk-dv/buildWithParameters?BRANCH=<branch>` (`/` as `%2F`; default `master`) |
| `fk-prod` | Deploys the image of a green `master` build of `fk-dv` to prod | `POST /job/fk-prod/buildWithParameters?DV_BUILD=fk-dv%23<n>` |

The deploy jobs never start by themselves. The same Jenkins runs other projects' jobs; never start, stop or change those.

## Credentials

- `~/.env.fk` holds `JENKINS_URL`. `~/.env.jenkins` holds `JENKINS_USER` and `JENKINS_TOKEN`. If a file or line is missing, ask the user to add it.
- Load them without printing: `set -a; . ~/.env.fk; . ~/.env.jenkins; set +a`. Never echo, log or commit them, or put the address or token in a PR. Pass the token only with `curl -u "$JENKINS_USER:$JENKINS_TOKEN"`.

## Approval

- **Tests:** run `fk-verify` after every push of your own to a pull request, without asking.
- **Dev:** deploy when the user asks.
- **Prod:** deploy only when the user asks for prod in this conversation. A verified dev build is not approval. State the build number, commit and what changes for players before starting.

## Verify a pushed change

1. Note the commit and pull request: `git rev-parse HEAD` and `gh pr view --json number,isCrossRepository`. A pull request from a fork is never built. Tell the user instead.
2. Scan now with `POST $JENKINS_URL/job/fk-verify/build?delay=0`.
3. In the background, run `gh pr checks <n>` every 20 seconds until the Jenkins check for that commit passes or fails. If none appears within 3 minutes, read `$JENKINS_URL/job/fk-verify/indexing/consoleText`.
4. On failure, read the pull request comment marked `<!-- fk-verify -->`, then the build's `consoleText` if that isn't enough. Fix the first error, commit, push and start again.

## Deploy

1. **Check access.** `curl -s -m 10 -u … "$JENKINS_URL/job/fk-dv/api/json?tree=lastBuild[number,building]" -g`. `401` is a wrong token, `404` means the job doesn't exist, and a timeout means this machine isn't on the network. Don't start a second build while one is running.
2. **Start the job** with `curl -s -i -X POST -u …`. The `Location:` header is the queue item.
3. **Find the build number.** Poll `<queue item>/api/json?tree=executable[number]` with `-g` every few seconds.
4. **Wait.** Poll `$JENKINS_URL/job/<job>/<n>/api/json?tree=building,result` every 20 seconds in the background.
5. **On failure,** read `consoleText` and find the first error. The deploy script prints the last 100 log lines of each container.
6. **Verify** the table below, then report the job, build number, commit, result and what you checked.

Dev is `https://dv.farmersandkings.com` and prod is `https://farmersandkings.com`. Dev opens only on the home network.

| Check | Expect |
|---|---|
| `/` | 200, the game |
| `/api/health` | 200, the deployed commit, database answering |

Add a row here whenever a feature adds something worth checking.

## Roll back prod

Promote the last good `fk-dv` build with `fk-prod`. It needs the same approval. The database isn't rolled back, so first check that no migration since that build breaks the older version, and tell the user what you found.

## Don't

Change job or credential settings, delete builds, or restart Jenkins.
