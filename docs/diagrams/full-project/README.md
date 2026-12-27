# Full project: architecture in pictures

> Twiggy Genie lets any AI assistant order food safely. These ten pictures show how.
> Made with `/architecture-diagram the full project` on 2026-12-27 from PLAN.md. Status: design, not built yet.

## In one minute
- One app holds the shop's API, the MCP server and our own agent.
- The model only suggests. Plain code decides about allergens, diet, money and "yes".
- An order needs a preview first, and the preview's id dies if anything changes.
- Friends can share a table, and each plate is checked against its own person.

## How to read the pictures
- Read left to right, top to bottom. The words on an arrow say what moves.
- Colour shows the kind of part. Each picture has a key at the bottom.

## 1. Twiggy Genie in one picture
![A person uses the web app, any assistant uses the MCP server, both reach the same services and rules](01-big-picture.jpg)

- Two doors on the right side of the app: our own **Genie agent** and **any AI assistant**. Both use the same 8 tools.
- **Services** ask **Rules in core/** before anything changes.
- The language model is outside the app. It can suggest, it cannot write to the database.
- More: [PLAN.md](../../../PLAN.md#7-how-the-parts-fit)

## 2. What runs where
![GitHub runs checks, Vercel serves pages and functions, Neon stores data](02-deployment.jpg)

- A push runs the checks first. Vercel then deploys.
- Keys live only in **Environment variables**.
- The eval run tests the live link, the same one the judges open.
- More: [PLAN.md](../../../PLAN.md#6-tools-and-versions)

## 3. One order, from a sentence to the door
![A wish becomes a search, a cart, a preview, a yes, an order and a delivery](03-one-order.jpg)

- Violet boxes are the model: it reads the wish and shows plates.
- Every blue box is our code. The guard runs at search, add, preview and place.
- An edit is not a yes. It goes back to the cart and needs a new preview.
- More: [PLAN.md](../../../PLAN.md#8-contracts)

## 4. What place_order checks before it says yes
![Four checks in one database transaction, each with its own way to stop](04-confirmation.jpg)

- Read it left to right. Any "no" stops the order.
- The last check asks again above ₹2,000 or above the budget, with a new id.
- Everything happens in one transaction, so half an order cannot exist.
- More: [PLAN.md](../../../PLAN.md#93-confirmation-coreconfirmts-svcorderts)

## 5. May this person have this dish?
![A dish and one person's rules go through three questions](05-guard.jpg)

- First, words are made equal: groundnut and moongphali are peanut.
- The dish name counts as evidence, not only the label.
- Unknown allergens mean "cannot be sure", which is a no.
- More: [PLAN.md](../../../PLAN.md#91-guard-coreguardts)

## 6. When Genie asks, acts or waits
![A message is read, then code picks refuse, ask, act or wait](06-ask-or-act.jpg)

- Safety comes first, then "is this enough to choose?".
- Only one question at a time.
- **place_order** is hidden from the model until a plain yes.
- More: [PLAN.md](../../../PLAN.md#10-genie-the-agent)

## 7. A menu that tries to give orders
![Five layers between poisoned menu text and an order](07-hidden-instructions.jpg)

- Layers 1 and 2 keep the text away from every model.
- Layers 4 and 5 still hold if a model is fooled.
- More: [PLAN.md](../../../PLAN.md#11-hidden-instructions-in-restaurant-data)

## 8. The Safe Table
![Friends join by link, code matches a restaurant, everyone approves, a receipt is signed](08-safe-table.jpg)

- Each friend sets their own rules, with no account.
- The match protects the hardest person to feed.
- A changed plate clears only that person's yes.
- More: [PLAN.md](../../../PLAN.md#5-x-factor-the-safe-table)

## 9. Tables and how they connect
![Fourteen boxes showing people, carts, orders, parties and the catalogue](09-data-model.jpg)

- Read the middle column down: users, carts, orders.
- One confirmation id can make only one order.
- **cart_items** knows whose plate each dish is on.
- More: [ARCHITECTURE.md](../../../ARCHITECTURE.md#10-data-model)

## 10. How we know it works
![Cases run against the live app, code checks the database, failures loop back](10-evals.jpg)

- A fresh user for each case.
- The database is checked, not the words.
- Both the first and the last run are published.
- More: [PLAN.md](../../../PLAN.md#13-evals-m6)

## Built vs planned
| Part | Status | Task |
|---|---|---|
| Everything in these pictures | planned | G0 to G5 in PLAN.md |

## Words used
| Word | Meaning |
|---|---|
| MCP | A shared way for AI assistants to use another app's tools |
| Bearer token | A secret text that says which user is calling |
| Fingerprint | A short code made from the order. Any change gives a different code |
| Transaction | A group of database steps that all happen or none do |
| ETA | Minutes until the food arrives |

## Edit these diagrams
- Change `diagrams.json`, then run from the repo root:
  `npm ci --prefix .claude/skills/architecture-diagram/scripts` once, then
  `node .claude/skills/architecture-diagram/scripts/render.mjs docs/diagrams/full-project/diagrams.json`
- Or open an `.excalidraw` file at https://excalidraw.com. Hand edits are lost on the next render.
