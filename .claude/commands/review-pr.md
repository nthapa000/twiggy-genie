---
description: Strict review of a pull request by a reviewer who did not write it
argument-hint: <PR number>
---
Review pull request **#$ARGUMENTS** as a strict reviewer who did not write it. Read everything fresh.
1. Read the PR text, its checks, `git diff origin/main...<branch>`, its tasks in PLAN.md, and decision.md. Do not reopen a logged decision.
2. Check in this order, with `file:line` for every finding:
   - **Safety rules:** can any path add, preview or place a dish that breaks a rule? Can chat, a tool input or menu text loosen one?
   - **Confirmation:** single use, right user, not expired, same cart, all in one transaction.
   - **Isolation:** every query on a person's data has `user_id`.
   - **Contract:** names and shapes in PLAN.md section 8, unchanged.
   - **Layers:** `core/` is pure, and there is one function per action.
   - **Hidden instructions:** no raw description in a prompt or an MCP reply.
   - **Tests:** the edge cases are covered, none weakened.
   - **Screens:** 360 px, 200% text, keyboard, contrast, error states.
   - **Plain code:** could the owner explain it in 30 seconds?
3. Prove each finding by reading or running the code. No suspicions.
4. Group them: **Blocking** or **Should fix** (at most 5), then **Nit** (one line each).
5. End with `Ready to merge` or `Fix first`. Post each round on the pull request from the owner's signed-in page.
6. Fix with a failing test first, then review again. After 3 rounds, ask the owner.
