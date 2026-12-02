---
name: write-tests
description: Add or improve tests for changed or untested code, following the repo's existing test patterns. Use when asked to add tests, when coverage is missing for a change, or before fixing a bug.
---

# Write tests

1. **Find the pattern.** Open two existing test files near the code. Match their runner,
   naming, folder layout, fixtures and assertion style. Don't introduce a new library.
2. **Pick cases from behaviour, not lines.** For each public function changed:
   happy path, boundaries (empty, one, many, max), invalid input, and the failure mode.
3. **For a bug fix,** write the test first, run it and show it fails, then fix the code.
4. **Keep tests independent.** No shared mutable state, no order dependence, no real network.
5. **Run** the new tests, then the whole file. Report which cases you added and why.

Never weaken an assertion or mark a test as skipped to get green.
