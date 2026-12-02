---
name: ship-pr
description: Take finished work to a pull request - verify, branch, commit with the team convention and open a PR with the template filled in. Use when the developer says the change is done or asks to open a PR.
---

# Ship a PR

1. **Verify.** Run `npm test`, `npm run lint` and `npm run typecheck`. If anything fails,
   fix it and rerun only what failed. Never skip or delete a test.
2. **Review your own diff.** `git diff` and read it as a reviewer would. Remove debug output,
   commented-out code and unrelated changes.
3. **Branch.** If on `main`, create `feat/…`, `fix/…` or `chore/…` from the change.
4. **Commit.** Subject `type(scope): message`, lowercase, imperative, under 72 characters.
   Body: why the change was needed, not what the diff already shows.
5. **Push and open the PR.** Fill `.github/pull_request_template.md`:
   - What and why, in plain words
   - How it was tested (commands run, cases covered)
   - Anything the reviewer should look at closely
6. **Hand back** the PR link and a one-line summary. Don't merge.
