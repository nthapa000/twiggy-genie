# Twiggy Genie
Contest build. Owner: Nishant. The live link must work at all times.

## Read first
- status.md, then the task in PLAN.md and the one section it names. Not the rest.
- ARCHITECTURE.md section 3 before adding a file.

## Rules that never bend
- The model suggests, code decides. Diet, allergens, money and "yes" live in `core/`, never only in a prompt.
- `core/` is plain functions: no database, clock, network or model. Time comes in as an argument.
- One action, one function in `svc/`. Web, MCP and Genie all call it.
- Keep these exactly: `POST /api/eval/token`, `/mcp`, and the tools search_restaurants, get_menu, add_to_cart, view_cart, preview_order, place_order, track_order, cancel_order.
- Unknown allergen data is unsafe. Tool inputs and chat can make rules stricter, never looser.
- Raw restaurant descriptions never reach a model or an MCP reply.
- Every query on a person's data has their `user_id`.
- Eval numbers are published as they came out. Never remove a failed case.

## How to build
- Test first for `core/`, `svc/` and `mcp/`. Never weaken a test to pass.
- Run `pnpm check` before every push. Never skip hooks.
- Files under 250 lines. The owner must be able to explain any line, so pick the plain version.
- Short variable names. Short comments, one line, above the code, saying why.
- Screens: 360 px, 200% text, keyboard, contrast, loading, empty and error states.
- UI words are plain English. No emojis, no "--" dashes, in the app and in docs.
- Look: PLAN.md section 12. Green and red only for safety. Squares are checks, circles are food.

## How to work
- One gate, one branch, one pull request. Each sub-task is a commit: `feat(core): add the guard`.
- Update status.md, decision.md and docs/progress/PROGRESS.md in every pull request. New choices get options, pick, reason, cost.
- Only the owner's name on commits and pull requests, no AI credit line. AI use goes in the README's AI usage log.
- `/pre-push` before pushing, `/review-pr` with a fresh reviewer before merging.
- Keep going task by task. Stop only for PLAN.md section 4, for money, and before deleting data or force pushing.
- Never open, print or commit `.env`. Names only.
- Every commit is pushed. Reviews are posted from the owner's own GitHub page, then every finding is fixed.
