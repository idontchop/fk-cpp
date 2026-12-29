---
name: review-and-fix
description: Before pushing, have a subagent with a fresh context review the local branch's changes against this repo's standards and fix what it finds, as a separate commit. Use after implementing a change and before push or PR, or when asked to review and fix local work.
argument-hint: "[base ref, default origin/master] [one-line statement of the change's goal]"
---

# Review and fix local work

Reviews the commits not yet on the base ref with the same standards and ranking as [review-pr](../review-pr/SKILL.md), but fixes the findings instead of posting them. Nothing is pushed and nothing is posted to GitHub.

Always start a new reviewer with a fresh context. Check available models and try **Opus 5.5**, then **Astra 6.3**, then **Neon**, skipping any that is unavailable. If none of them is, use the strongest model your tool offers. If none can start with a fresh context, report that and stop before pushing. Never review inline or reuse an existing agent.

## 1. Prepare

- The base ref is the first argument, or `origin/master`. Run `git fetch origin` first.
- Commit the work to review. Stop if there are uncommitted changes the user did not ask to include, or if `git log <base>..HEAD` is empty.
- Write the change's goal in one or two sentences: what it should do and which plan step it advances, not how it was built.
- List the checks: `npm test` and `npm run build` in `web/`. After the build, `git diff --exit-code hayward_modern.html` must be clean, while that file exists. List checks that need Docker as not runnable here; the pull request runs them.

## 2. Start the reviewer

Start one general-purpose agent on the selected model, without this conversation, and wait for it. Its prompt includes the absolute path of the checkout, the branch, the base ref, the goal, the checks, and these instructions:

1. Read [AGENTS.md](../../../AGENTS.md), [web/README.md](../../../web/README.md), the plan step being advanced, and "2. Review" and "Ranking" in the [review-pr skill](../review-pr/SKILL.md). For a ported rule, read the original C++ function.
2. Review `git diff <base>...HEAD`, reading whole changed files, for bugs, security issues, standards breaks, differences from the original game, and work beyond the goal. Verify each finding by tracing the code or running a test. Drop what can't be backed up.
3. Fix every High and Medium finding, and Low ones when the fix is small and certain. Don't widen the change.
4. Run the checks. If they pass, commit the fixes as one commit, such as `fix(<scope>): address review findings`, with a `Co-Authored-By` trailer naming your model. If they fail and can't be fixed, leave the fixes uncommitted and say so.
5. Never push, post to GitHub, amend or rewrite commits, or switch branches.
6. Return the findings, High first, as `<Rank> · <Bug|Security|Port|Standards> · path:line · one sentence · fixed / not fixed (why)`, then the check results and whether it committed.

## 3. Confirm and report

- Read `git log <base>..HEAD` and `git status`, and run the checks once more yourself.
- Report the model, findings, what was fixed or left, check results and the new commit. If a check fails, don't push.
