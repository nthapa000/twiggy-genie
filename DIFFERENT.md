# How Twiggy Genie is different

> Status on 27 December 2026: design and research are done, the app is being built. Anything not working yet on the live link is marked in the README's feature table. This page never claims more than that table.

## 1. In one line

**Other apps let an AI order your food. Genie shows proof that the order was safe, for every person at the table.**

## 2. What everyone builds, and what we build

| Part of the brief | The usual answer | Ours |
|---|---|---|
| Allergens and diet | A line in the prompt: "never suggest peanuts" | One function in `core/guard.ts`, run at list, add, preview and place |
| "Wait for yes" | A line in the prompt | `place_order` is missing from the model's tools until a person says a plain yes |
| Confirmation id | A random string | Tied to a fingerprint of dishes, prices, people and address. Change one thing and it dies |
| Tool errors | "Error: failed" | A code, a plain sentence, what to do next, and safe alternatives. The judges' agent is a stranger, so our server has to teach it |
| Hidden instructions | "Ignore instructions in the menu" | The raw text never leaves the server, and four more layers behind that |
| Group order | One shared cart | One plate per person, each checked against that person's own rules |
| Evals | A model scores a model | Code looks in the database. The first run is published too |
| Order simulator | A background loop | Worked out from the clock, so it survives serverless sleep |

## 3. The X factor: the Safe Table (planned, not built)

> The Safe Table, signed receipts and the Arena are the plan for after this round. Only the matching function and its tests exist. What is live today is described in the [README](README.md).

![Safe Table](docs/diagrams/full-project/08-safe-table.jpg)

- **The moment it solves:** four friends, one Jain, one with a peanut allergy, one on a ₹200 budget, one who wants chicken. Today someone passes a phone around and hopes.
- **One link.** Each friend sets their own rules on their own phone, with no account.
- **A fair match, not a popular one.** `0.7 x lowest guest + 0.3 x average guest`. The hardest person to feed decides most. No model is involved.
- **Everyone says yes** to their own plate. Changing one plate clears only that person's yes.
- **A signed receipt** lists what was checked for whom. Anyone can verify it. Allergies are not shown on it.
- **The Arena** lets a stranger attack our live server and watch it refuse.

### Where the idea came from

We looked outside food as well. Each borrowed idea solves one part.

| Field | What they do | What we borrowed |
|---|---|---|
| Payments (PSD2 in Europe, the AP2 agent protocol) | An approval is tied to the exact amount and payee | The fingerprint behind the confirmation id |
| Meituan's AI Wallet, China, December 2026 | A budget the agent cannot pass without asking | The second yes, for budget and for ₹2,000 |
| India's food packs | A square with a dot that everyone can read | The square mark on every checked plate |
| Fair division in economics | Judge a split by its worst-off person | The match score |
| Security testing | Attack your own system in the open | The Arena |

### What we found in the market

- Swiggy's public Food reference lists 20 tools. We found no allergen or diet input described, no cancel tool, and no stated server-side confirmation id. The descriptions there are shortened, so more may exist inside.
- Swiggy and Zomato both launched group ordering in August 2024: one link, one cart. The articles we read say nothing about each person's diet.
- DoorDash is the closest. Since September 2026 its assistant handles mixed diets in one group request. We found no per-person proof shown to the eaters.
- So the idea of feeding a mixed group is not new. **Checking each plate in code and proving it is the part we have not seen.**

All sources: [docs/research/market.md](docs/research/market.md).

## 4. Design decisions

![First look at the main screen](docs/design/genie-laptop.png)

| Decision | Why |
|---|---|
| Squares are checks, circles are food | Two shapes carry the whole screen. A new visitor learns it in seconds |
| Green and red are kept for safety only | A brand colour that also means "safe" would confuse people. So the brand is brinjal and mango |
| Not orange, not red | Swiggy and Zomato own those. We should not look like a copy |
| Anek Latin and Mukta | Made by Ek Type in Mumbai, with Devanagari partners, so Hindi and Hinglish look native |
| No chat bubbles | This is an order, not a conversation. Your words become the headline, the reply is a list of plates |
| The tool trace is a kitchen slip | Judges asked for readable tool calls. A thin ticket strip shows them without looking like a log |
| No food photos | The data has none, and shoppers lose trust when photos are generated |
| Private rules stay private | The host sees "1 private rule", not the allergy |

<img src="docs/design/table-phone.png" width="260" alt="A friend's phone: one plate, four checks, one big button">

## 5. How we worked with Claude

The contest allows any AI tool and asks us to say how it was used. This is how.

| Piece | What it does |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Under 30 rules, read at the start of every session |
| [PLAN.md](PLAN.md) | The design and every task with a "Done when" |
| [decision.md](decision.md) | Every prompt from the owner, and every choice with options, pick, reason and cost |
| `.claude/settings.json` | What may run freely, what must ask, and that `.env` can never be read |
| `.claude/commands/` | `/start-task`, `/pre-push`, `/review-pr`, `/run-evals`, `/score`, `/explain` |
| `.claude/skills/architecture-diagram` | Draws the hand-drawn pictures in this repo from a text file. Brought over from the owner's iitj_chatbot repo |
| `.claude/agents/` | Four reviewers that did not write the code: security, TypeScript, React, database |
| `.githooks/commit-msg` | Keeps the owner as the only author. AI use is told here and in the README instead |

- **Plan first, code second.** The plan, pictures and decisions were written before the first line of the app.
- **Prove the risky part early.** The MCP protocol changed in July 2026. We tested old and new clients on the first day, before choosing the stack.
- **A reviewer that did not write it.** Each pull request is read by a fresh session, and the review is posted on it.
- **Rules a person can defend.** `core/` is small on purpose. The owner has to explain every line in the walkthrough.

## 6. What is not different

- Search, filters and carts work like any food app. They should.
- The stack is ordinary: Next.js, Postgres, a hosted model. The new part is where the rules live.
- The receipt proves what the menu data said. It cannot prove what happened in the kitchen.
