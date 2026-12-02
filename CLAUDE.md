# Project rules

Every Claude Code session reads this file first. Keep it short and true. Replace the
example values with your project's.

## Stack

- TypeScript (strict), Node 22
- Tests: Vitest. Lint: ESLint. Types: `tsc --noEmit`

## Commands

```bash
npm test          # run all tests
npm run lint      # eslint
npm run typecheck # tsc --noEmit
```

## How we work

1. **Plan before code.** For anything over ~30 lines, run `/plan-feature` first and get the
   plan agreed.
2. **Branch per change.** Never commit to `main`. Branch names: `feat/…`, `fix/…`, `chore/…`.
3. **Tests come with the change.** New behaviour gets a test. A bug fix gets a test that
   failed before the fix.
4. **Small PRs.** Aim for under 400 changed lines. Split bigger work.
5. **Ship with `/ship-pr`.** It runs the checks, writes the commit and fills the PR template.

## Definition of done

- `npm test`, `npm run lint` and `npm run typecheck` pass
- The PR says how it was tested
- No secrets, no `console.log` left behind, no commented-out code
- Public functions have a one-line doc comment

## Conventions

- Commit subject: `type(scope): message`, lowercase, imperative (`feat(auth): add magic link login`)
- Prefer pure functions; keep I/O at the edges
- Errors: throw typed errors, never swallow them

## Never

- Edit `.env*`, keys or credentials (a hook blocks this)
- Disable, skip or delete a failing test to get green
- Add a dependency without saying why in the PR
