# How the app is being built

The story in order, newest at the bottom. Reasons are in [decision.md](../../decision.md), the task list is in [status.md](../../status.md).

## 27 December 2026: plan, research and pictures

| Step | What was made |
|---|---|
| Research | Rivals in India, the US and China, UI findings, protocol and model limits: [market.md](../research/market.md) |
| Proof | Old and new MCP clients on one route, and the whole stack in one build: [proof.md](../research/proof.md) |
| Plan | [PLAN.md](../../PLAN.md), 7 gates |
| Pictures | [10 diagrams](../diagrams/full-project/README.md) |
| First look | One laptop screen and one phone screen. A drawing, not the app |

## 27 December 2026: the rules

| Step | What was built |
|---|---|
| S-01 | Checks on every pull request: types, lint, tests, build, a scan for keys, a scan for AI credit lines. A lint rule stops `core/` from touching the database, the clock or a model |
| D-01 | The dataset, read line by line: [dataset.md](../research/dataset.md). 8 poisoned descriptions, 9 closed places, and no biryani kitchen in half the cities |
| C-01 to C-05 | Allergen words, the guard, money, ETA, stages, the fingerprint, yes words, search, the table match |

- The tests were written and pushed first, all failing, then each rule was added in its own commit.
- What the tests found: the first search said "not found" for "10 paneer biryanis for the office", and one trap pattern left half a comment behind.

## First look, before the app

<img src="../design/genie-laptop.png" width="760"> <img src="../design/table-phone.png" width="190">
