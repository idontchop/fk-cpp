---
name: review-security
description: Security pass for a pull request in this repo, run by review-pr when the PR touches the server, accounts, saves, the containers or deployment. Checks the usual web and sign-in holes, ways to cheat or reach another player's character, and ways into the home server. Use from review-pr, or when asked for a security review.
argument-hint: "<PR number or URL>"
---

# Security review of a pull request

Normally [review-pr](../review-pr/SKILL.md) runs this and posts its findings. On its own, follow review-pr's "1. Gather" and "4. Post and report" around the steps here.

Look for three kinds of attackers:

- **Strangers** who want accounts, data or a way into the home server, which also runs other things.
- **Players** who want gold, levels or another player's character without earning them.
- **Contributors** whose pull request runs code where it shouldn't, since the repository is public.

## 1. When to run

Run when a changed path is under `web/server/`, `deploy/` or `scripts/`, or is a `Jenkinsfile`, `package.json` or `package-lock.json`; when the browser code adds `innerHTML`, a URL, or changes how saves or sign-in work; when the README's server, account, save or environment design changes; or with `--security`. `--no-security` skips it, and so does a PR that touches only `blog/`.

## 2. Review

Ask of each change: who can reach this, and what do they get?

- **Accounts and sessions:** the account comes only from the session. Google's answer is checked on the server for signature, audience, expiry, state and nonce, and is used once. Only Google's ID for the person is kept. `/api/test-accounts` isn't registered unless `TEST_ACCOUNTS=on`, which the deploy script refuses for prod. Tokens are random, stored hashed, expire, and are replaced at sign-in. Cookies are `HttpOnly`, `Secure` and `SameSite`.
- **Actions:** each entry in the `POST /api` list states whether a play key may use it, and the default is no. The checks run before the action, and none has its own way around them. Someone else's character answers `404`.
- **Requests:** writes require JSON from the game's own origin. Bodies have a size limit and a schema. SQL uses bind parameters. Errors don't return stack traces or SQL.
- **Limits:** sign-in is limited by address, and play by account and key. The client address is trusted only from the proxy, so a player can't choose their own.
- **Page content:** names and remarks from players are shown with `textContent`, never as HTML.
- **Saves and cheating:** the browser sends choices, never results, a character or a date. A choice is accepted only if the server offered it, for the signed-in account's own character in that shard. Two requests at once can't both use the same turn. A shard's storyline draw, its secret parts and the visit's seed never reach a browser, an AI, a log or an error.
- **Play keys and AI players:** a key plays its account's characters and nothing else, is stored hashed and can be revoked. Text written by players reaches an AI only in its own labeled field, never mixed into the game's text or tool descriptions. A repeated request can't gain anything, and the random seed is never sent.
- **Containers and server:** `web` is published only on a loopback address, and its process isn't root. It gets only its own database password and the Google sign-in secret, never the `_owner` login's. The game's logins reach only their own database in the shared MySQL. No Docker socket, privileged mode, or host folder beyond the password files. Dev and prod share no volume, network or password.
- **Pipelines:** `fk-verify` never builds a pull request from a fork, runs on the worker instead of the deploy machine, and holds only the token for its comment. No pipeline prints a secret. Job parameters, such as the branch name, are checked before a shell sees them. Prod accepts only a digest from a green `master` build of `fk-dv`.
- **Secrets and privacy:** nothing listed in [AGENTS.md](../../../AGENTS.md#this-repository-is-public) is in the diff, an image layer or a log.
- **Dependencies:** maintained, from the expected publisher, locked, and without surprising install scripts.

Trace each finding from a reachable request to the data or machine it exposes. Drop anything you can't back up.

## 3. Rank and write

| Rank | Examples |
|---|---|
| **High** | Signing in as someone else, reading or changing another player's data, running code on the server, a leaked secret. |
| **Medium** | A missing rate limit, a hole that needs an unlikely race or a stolen session. |
| **Low** | Extra hardening, such as a tighter header or a shorter expiry. |

```text
**<Rank>** · [SECURITY] <who> can <do what> by <how>.
```

Return the findings to review-pr, High first, each with `path:line`. Hold back live, exploitable holes from the public review, as review-pr's step 4 says. If nothing was found, say so in one line and name the areas covered.
