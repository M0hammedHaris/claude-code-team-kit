# Rolling this out to a team in one week

| Day | What happens | Output |
|---|---|---|
| 1 | Audit: how the team uses AI today, where time goes, what broke recently | Scored audit (see `audit-checklist.md`) |
| 2 | Install the kit, run `/onboard-repo`, tune hooks to the real stack | `CLAUDE.md`, working hooks |
| 3 | Team skills: turn the 3 most repeated tasks into skills | 3 project skills |
| 4 | CI: checks plus the Claude review workflow on every PR | Green pipeline, review comments |
| 5 | Training: two sessions, live on a real ticket each | Every developer ships one PR with the workflow |

After two weeks, check: PR size, time from PR open to merge, how many review findings were
real, and which hooks fired most. Tune from there.
