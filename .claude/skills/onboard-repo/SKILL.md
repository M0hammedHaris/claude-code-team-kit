---
name: onboard-repo
description: Write or refresh CLAUDE.md for an existing codebase so every session starts with the right stack, commands and conventions. Use when adopting Claude Code on a repo or when CLAUDE.md is stale.
---

# Onboard a repo

1. **Detect the stack** from manifests (`package.json`, `pyproject.toml`, `go.mod`, etc.),
   lockfiles and CI config. Note the package manager actually used.
2. **Find the real commands** from scripts and CI: install, dev, test, lint, type-check, build.
   Run each once to confirm it works; note any that don't.
3. **Learn conventions from the code,** not from guesses: folder layout, naming, error
   handling, test location, commit style (`git log --oneline -30`).
4. **Write `CLAUDE.md`** using the kit's template headings: Stack, Commands, How we work,
   Definition of done, Conventions, Never. Keep it under 80 lines. Every line must be true today.
5. **List what you couldn't confirm** at the end of your reply so a human can fill it in.
