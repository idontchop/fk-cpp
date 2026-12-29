---
name: create-pr
description: Prepare, review, push, open and verify a GitHub pull request in this repo. Runs review-and-fix before pushing, opens the PR with gh using Conventional Commits, a current-state summary and Model attribution, then runs fk-verify through the jenkins skill. Use whenever opening or updating a pull request from a local branch.
argument-hint: "[base ref, default origin/master]"
---

# Create a pull request

Uses only command-line `git` and the `gh` CLI.

## 1. Check branch and commits

- Fetch the base ref (default `origin/master`).
- Confirm the branch is not `master`, matches `<type>/<short-kebab-case-topic>`, has no uncommitted changes meant for the PR, and is ahead of the base ref.
- Confirm every commit subject is a Conventional Commit, and that every commit an agent helped write ends with its `Co-Authored-By` trailer (see [AGENTS.md](../../../AGENTS.md#git-workflow)).
- **This repository is public.** Read `git diff <base>...HEAD` and `git log <base>..HEAD` for anything [AGENTS.md](../../../AGENTS.md#this-repository-is-public) forbids. Stop and tell the user if any is in a commit; a later commit doesn't remove it from history.
- If the PR completes a plan step, confirm its *Done when* line was checked and its mark changed.
- If the PR is a major decision or milestone, confirm it adds a [blog](../../../blog/README.md) entry.

## 2. Review and fix locally

- Run the [review-and-fix skill](../review-and-fix/SKILL.md) against the base ref, unless the user asked to skip it.
- Keep the reviewer's model and findings for the description.

## 3. Push and open the PR

- `git push -u origin <branch>`, then `gh pr create --base <base branch>` (without the `origin/` prefix), or `gh pr edit` for an existing PR.
- **Title:** a Conventional Commit.
- **Body:** the result in its current state, with no history notes, the plan step it advances, a short `## Review` section with what was found and fixed, and:

  ```markdown
  ## Model
  - Author: <model name, or unknown>
  - Reviewer: <model name>
  ```

## 4. Wait for the tests

- Run the jenkins skill's [Verify a pushed change](../jenkins/SKILL.md#verify-a-pushed-change). On failure, fix the first error, commit, push and repeat until it passes.
- If the `fk-verify` job doesn't exist yet (Foundation step 4 of the [plan](../../../implementation_plan.md)), run `npm test` and `npm run build` in `web/` and say in the report that only local checks ran.

## 5. Report

Give the PR URL, head commit, models, review summary and check result. Don't merge unless the user asks.
