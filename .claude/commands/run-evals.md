---
description: Run the evals on the live link, compare with the last run, explain what moved
argument-hint: "[genie or rules] [number of cases]"
---
1. Say how many model calls the run will make and which key pays. If it is more than the daily cap, stop and ask.
2. Run `pnpm evals` with **$ARGUMENTS**. Save the full result in `evals/results/`. Never delete an older one.
3. Show task success, constraint violations, average tool calls, latency and cost, next to the last run.
4. Rules-only below 100% is a blocker. Fix it before anything else.
5. For each failed case: what the person asked, what happened, the first wrong step, and which layer should have caught it.
6. After a fix, write it in `evals/failures.md`: failed, why, changed, new result. Then update the README table from the result file, not by hand.
