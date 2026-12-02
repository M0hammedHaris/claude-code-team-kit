# AI workflow audit checklist

Each item scores 0 (missing), 1 (partial) or 2 (in place). 20 is the maximum.

| # | Area | What "2" looks like |
|---|---|---|
| 1 | Shared project rules | A current `CLAUDE.md` (or equivalent) that every session reads |
| 2 | Real commands | Test, lint, type-check and build commands documented and working |
| 3 | Planning step | Non-trivial changes start with a written plan |
| 4 | Secret safety | Tooling blocks AI edits and reads of secrets |
| 5 | Fast feedback | Lint or type errors are caught at edit time, not at PR time |
| 6 | Tests as a gate | Work can't be called done with failing tests; no skipped tests |
| 7 | Reusable skills | Repeated tasks are written down once and shared |
| 8 | Review | AI-written changes get both automated and human review |
| 9 | PR hygiene | Small PRs, a template that asks how it was tested |
| 10 | Parallel work | Developers can run several sessions safely (worktrees, branches) |

The report lists the score, the three changes with the biggest payoff, and the effort for each.
