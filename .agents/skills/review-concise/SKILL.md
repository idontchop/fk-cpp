---
name: review-concise
description: Find excessive code and cut it, either as brief comments on a GitHub PR or as direct fixes to local work not yet pushed. Looks for long functions, needless variables, duplicated logic and code that modern JavaScript, Node or a declared library already covers. Use when asked to tighten, trim or simplify code.
argument-hint: "[<PR number or URL> [--post]] | [--local [base ref, default origin/master]]"
---

# Review for concise code

Finds code that says in many lines what could be said in fewer, without changing behavior.

- **PR mode,** given a PR: comments on it, the way [review-pr](../review-pr/SKILL.md) does.
- **Local mode,** given `--local` or nothing: fixes uncommitted changes and unpushed commits in place.

## 1. Gather

- **PR mode:** review-pr's "1. Gather".
- **Local mode:** run `git fetch origin`. The scope is `git diff <base>...HEAD`, `git diff HEAD` and untracked files. Stop if it is empty. Note which files have uncommitted changes, because those stay uncommitted.
- List what the code can use: the Node version in `web/README.md`, the libraries in `web/package.json`, and helpers already in `web/`.

## 2. Review

Judge only lines the change adds or edits, plus older code it makes redundant. Fewer lines is the goal only when the result is as clear or clearer.

- **Function size:** split a function that does several jobs. Inline a helper called once whose name adds nothing.
- **Duplication:** repeated blocks within the diff or with existing code, such as geometry, menu or dialogue helpers that already exist.
- **One line where it fits:** single-statement guards, ternaries instead of assign-only `if`/`else`, array methods instead of loops with flags.
- **Data over steps:** things described as lists or objects, and values built with `map` or `filter` instead of changed in a loop. Loops stay for steps that must happen in order.
- **Needless variables:** assigned and returned at once, or copied for no reason.
- **Built-ins over hand-written code:** `?.`, `??`, destructuring, `Object.groupBy`, `structuredClone`, `node:crypto`, `node:util`, and Fastify schemas instead of manual checks.
- **Tests:** a table of cases instead of repeated tests.
- **Dead weight:** unused code, commented-out code, comments that restate the code.

**Guardrails:** never change behavior, a game rule, the order of random rolls, dialogue, an API or the save format. Don't golf. A new dependency is only a suggestion.

**Ranks:** **Medium** for a function doing several jobs, duplicated logic, or code an existing helper covers. **Low** for the rest. Excess code is never High; report a hidden bug through review-pr.

## 3a. PR mode

Write `**<Rank>** · Concise: <sentence>`, at most about 25 words, with a suggestion block when the exact text is certain. Show the findings first. Post only with `--post` or the user's yes, as one `COMMENT` review.

## 3b. Local mode

1. Fix what the guardrails allow, and list the rest.
2. Run `npm test` and `npm run build` in `web/`. Undo any fix that breaks them.
3. Leave fixes to uncommitted work uncommitted. For unpushed commits, make one separate commit, such as `refactor(<scope>): trim excess code`, with a `Co-Authored-By` trailer naming your model.
4. Never push, amend, rebase or switch branches.
5. Report each finding as `<Rank> · path:line · one sentence · fixed / not fixed (why)`, the check results and any commit.
