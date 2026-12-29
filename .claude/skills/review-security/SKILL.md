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

Run when a changed path is under `web/server/`, `deploy/`, `scripts/` or `.github/`, or is a `Jenkinsfile`, `package.json` or `package-lock.json`; when the browser code adds `innerHTML`, a URL, or changes how saves or sign-in work; when the README's server, account, save or environment design changes; or with `--security`. `--no-security` skips it, and so does a PR that touches only `blog/`.

## 2. Review

Ask of each change: who can reach this, and what do they get?

- **Accounts and sessions:** the account comes only from the session. Passwords use scrypt with a random salt and a constant-time compare. Sign-in doesn't reveal which names exist, by answer or by timing. Tokens are random, stored hashed, expire, and are replaced at sign-in. Cookies are `HttpOnly`, `Secure` and `SameSite`.
- **Requests:** writes require JSON from the game's own origin. Bodies have a size limit and a schema. SQL uses bind parameters. Errors don't return stack traces or SQL.
- **Limits:** sign-in and registration are limited by address and name. The client address is trusted only from the proxy, so a player can't choose their own.
- **Page content:** names and remarks from players are shown with `textContent`, never as HTML.
- **Saves and cheating:** a save can't be written to another account, reach the server with an old revision, or carry a date the browser chose. While rules run in the browser, edited saves are a known limit, so flag only what lets one player affect another. Once rules run on the server, the browser sends choices, never results.
- **Containers and server:** Postgres is never published on the host, `web` is bound to loopback, and its process isn't root. `web` gets only the `fk` password, never `fk_owner` or `fk_admin`. No Docker socket, privileged mode, or host folder beyond the password files. Dev and prod share no volume, network or password.
- **Pipelines:** pull request code never runs on Jenkins. Workflows don't use `pull_request_target`, hold no secrets, have a read-only token and pin actions by commit. Job parameters are checked before a shell sees them.
- **Secrets and privacy:** nothing listed in [AGENTS.md](../../../AGENTS.md#this-repository-is-public) is in the diff, an image layer or a log.
- **Dependencies:** maintained, from the expected publisher, locked, and without surprising install scripts.

Trace each finding from a reachable request to the data or machine it exposes. Drop anything you can't back up.

## 3. Rank and write

| Rank | Examples |
|---|---|
| **High** | Signing in as someone else, reading or changing another player's data, running code on the server, a leaked secret. |
| **Medium** | A missing rate limit, a sign-in that reveals names, a hole that needs an unlikely race or a stolen session. |
| **Low** | Extra hardening, such as a tighter header or a shorter expiry. |

```text
**<Rank>** · [SECURITY] <who> can <do what> by <how>.
```

Return the findings to review-pr, High first, each with `path:line`. Hold back live, exploitable holes from the public review, as review-pr's step 4 says. If nothing was found, say so in one line and name the areas covered.
