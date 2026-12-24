# The daily workflow

One developer, several Claude sessions, one standard.

## 1. Plan

Open the ticket in Claude Code and run `/plan-feature`. Read the plan, answer its questions,
cut scope if it says L. Nothing gets built until the plan is agreed. This is where most of the
time savings come from: rework drops because the AI and the developer agreed on the shape first.

## 2. Build in a branch

Claude edits files. After every edit the `post-edit-check` hook lints the file and hands
errors straight back, so problems are fixed one file at a time instead of piling up.
The `guard-secrets` hook blocks edits and common shell writes to `.env` and key files. It
guards against accidents. A script can still write them, so keep real secrets out of the repo.

## 3. Verify

When Claude tries to finish, the `stop-verify` hook runs the tests. If they fail, Claude is
sent back once with the failures. A second attempt to finish goes through even if tests still
fail, so check the result yourself. The hook only runs when there are uncommitted changes, so
it won't catch a failure that's already committed. Claude is told never to skip a test to get
there.

## 4. Self-review

Ask the `reviewer` agent to review the branch. It's read-only and reports file, line,
severity and a failing input for each problem.

## 5. Ship

Run `/ship-pr`. It reruns the checks, writes a conventional commit and fills the PR template,
including how it was tested.

## 6. Team review

Your CI should run lint, types and tests. The kit doesn't install that part, so set it up
yourself. The Claude review workflow comments on the PR. A human still
approves and merges.

## Running sessions in parallel

Use one git worktree per task so sessions never step on each other:

```bash
git worktree add ../app-feat-login -b feat/login
cd ../app-feat-login && claude
```

A typical split: one session builds the feature, a second writes tests for last week's code,
a third investigates a bug. Each has its own branch and its own PR. Remove a worktree with
`git worktree remove ../app-feat-login` once its PR merges.

## Rules of thumb

- If a task needs more than one plan, it's two PRs.
- If you re-explain the same thing twice, add it to `CLAUDE.md` or a skill.
- If a hook gets in the way, fix the hook. Don't turn it off.
