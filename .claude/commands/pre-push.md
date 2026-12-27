---
description: Checklist before pushing a branch
---
Report PASS, FAIL or N/A for each:
1. Only files this gate needs have changed.
2. `pnpm check` passes. `pnpm e2e` passes if a screen changed.
3. The contract test passes: test token, `/mcp`, 8 tool names.
4. Tests came first and none were weakened or skipped.
5. No key, `.env` content or personal data in the diff or the PR text.
6. `sh tools/credit.sh origin/main..HEAD` is clean.
7. status.md, decision.md and docs/progress/PROGRESS.md are up to date.
