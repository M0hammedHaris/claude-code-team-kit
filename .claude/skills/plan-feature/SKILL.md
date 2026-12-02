---
name: plan-feature
description: Turn a ticket or feature request into a short spec, an implementation plan and test cases before writing code. Use for any change over ~30 lines or touching more than one module.
---

# Plan a feature

Do not write production code in this skill. The output is a plan the developer agrees to.

1. **Restate the goal** in two sentences: who needs it and what changes for them.
2. **Read before planning.** Find the files involved (search, don't guess). Note existing
   patterns the change must follow.
3. **List open questions.** If any would change the design, ask them now and stop.
4. **Write the plan** in this shape:

   ```markdown
   ## Goal
   ## Out of scope
   ## Changes
   - path/to/file.ts: what changes and why
   ## Test cases
   - [ ] happy path: …
   - [ ] edge case: …
   - [ ] failure: …
   ## Risks
   ## Size: S (<100 lines) | M (<400) | L (split it)
   ```

5. If the size is L, propose how to split it into PRs that each ship on their own.
6. Save the plan to `docs/plans/<branch-name>.md` only if the developer asks.
