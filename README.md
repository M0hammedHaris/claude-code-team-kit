# Claude Code Team Kit

A drop-in setup that lets a small dev team use Claude Code with a proper engineering
lifecycle: shared project rules, reusable skills, guard-rail hooks, a review agent and CI
checks that treat AI-written code like any other code.

Most teams "use AI" one developer at a time, each with their own prompts and habits. The
result is inconsistent code, unreviewed changes, and secrets or broken tests slipping
through. This kit turns that into one team workflow.

## What's inside

| Path | What it does |
|---|---|
| `CLAUDE.md` | Project rules every session reads first: stack, commands, conventions, definition of done |
| `.claude/settings.json` | Hooks and permissions shared by the whole team |
| `.claude/hooks/guard-secrets.sh` | Blocks edits and common shell writes to `.env`, keys and credentials before they happen |
| `.claude/hooks/post-edit-check.sh` | Lints and type-checks each file right after Claude edits it |
| `.claude/hooks/stop-verify.sh` | Blocks the first attempt to finish while tests are failing, and shows Claude the failures |
| `.claude/skills/plan-feature` | Turns a ticket into a short spec, a plan and test cases before any code |
| `.claude/skills/ship-pr` | Branch, test, commit convention, PR description, in one flow |
| `.claude/skills/write-tests` | Adds tests for changed code, following the repo's existing patterns |
| `.claude/skills/onboard-repo` | Writes a `CLAUDE.md` for an existing codebase |
| `.claude/agents/reviewer.md` | A read-only review agent that checks a diff for bugs, security and missing tests |
| `.github/workflows/ci.yml` | Lints, type-checks and tests `example/` on every PR. Copy it as a start for your own CI |
| `.github/workflows/claude-review.yml` | Posts an AI review on every PR, alongside human review |
| `.github/pull_request_template.md` | Forces "how was this tested" on every PR |
| `docs/lifecycle.md` | The day-to-day workflow: plan, build, verify, review, ship, with parallel sessions |
| `docs/rollout.md` | How to roll this out to a team in one week |
| `docs/audit-checklist.md` | The checklist used to score a team's current AI workflow |
| `example/` | A tiny TypeScript project so you can see every piece working |

## The lifecycle

```mermaid
flowchart LR
  T[Ticket] --> P["/plan-feature<br/>spec + test cases"]
  P --> B[Build in a branch<br/>hooks lint each edit]
  B --> V[Stop hook<br/>runs the tests]
  V --> S["/ship-pr<br/>commit + PR"]
  S --> R[CI + review agent<br/>+ human review]
  R --> M[Merge]
```

## Try it in 2 minutes

```bash
git clone <this repo> && cd claude-code-team-kit
(cd example && npm install && npm test)
claude    # from the repo root, then ask: "add a truncate() helper to example/ with tests"
```

Watch the hooks: Claude's edits get linted as they happen, edits and common shell
writes to `.env` are blocked, and if `npm test` fails when it first tries to finish, it gets
sent back with the failures.

## Install into your own repo

```bash
./scripts/install.sh /path/to/your/repo
```

This copies `.claude/`, the PR template and the Claude review workflow, and leaves your files
alone if they already exist. Then run `/onboard-repo` in Claude Code to generate your `CLAUDE.md`,
and edit the commands in `.claude/hooks/*.sh` to match your stack.

The installer doesn't add a test workflow. Set up your own CI to run your tests on every PR,
because a session can end with tests still failing. `.github/workflows/ci.yml` is an example to
copy from.

For the AI review workflow, add an `ANTHROPIC_API_KEY` secret to the repository. Without one the
workflow skips the review and still passes. You can review a branch locally instead: ask Claude
Code to use the `reviewer` agent.

## Want this set up for your team?

Built by [Mac Hive](https://machive.in). We install and tune this on your codebase, train
the team, and wire it into your CI:

- **AI workflow audit**: one repo, one call, written report in 48 hours. $500
- **Kickstart**: one week, setup on your repo plus two training sessions. $2,500
- **Team rollout**: two to three weeks, CI agents, MCP servers, review pipeline and playbook. $5,000

Book at [machive.in/contact](https://machive.in/contact).

## License

MIT
