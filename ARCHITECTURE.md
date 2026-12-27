# Twiggy Genie: architecture

> Design written 27 December 2026, before the code. Task E-04 checks every line here against the real code before submission. The reasons behind each part are in [PLAN.md](PLAN.md), the full decision log is in [decision.md](decision.md).

## 1. In one minute

- **Three pieces, one app.** The Commerce API, the MCP server and the Genie web app live in one Next.js project.
- **One set of rules.** Web, MCP and Genie all pass through the same functions. No path can skip a check.
- **The model suggests, code decides.** Diet, allergens, money and "yes" are plain TypeScript with tests.
- **An order needs proof.** `preview_order` saves a fingerprint of the exact order. `place_order` works only if nothing has changed.
- **The X factor is the Safe Table.** Every friend brings their own rules, code finds the kindest restaurant, and the order gets a signed receipt.

![Big picture: a person uses the Genie web app, any assistant uses the MCP server, and both reach the same services, rules and database](docs/diagrams/full-project/01-big-picture.jpg)

## 2. What runs where

![Deployment: GitHub runs checks, Vercel serves the pages and functions, Neon holds the data, model APIs are used only for chat](docs/diagrams/full-project/02-deployment.jpg)

| Part | Where | Note |
|---|---|---|
| Pages, API, `/mcp`, live stream | Vercel functions | One region, the same one as the database. A stream can run up to 300 seconds, then the browser reconnects |
| Data | Neon Postgres | Pooled connection, one transaction for placing an order |
| Model | Gemini, then Groq or OpenRouter | Used only by Genie. The MCP server never calls a model |
| Weather | Open-Meteo | Skipped if it does not answer quickly |
| Secrets | Vercel environment variables | Names only in `.env.example` |

## 3. Layers

```
app/  ui/          screens and routes, no rules
genie/  mcp/       two ways in: our agent, and everyone else's
svc/               one function per action, owns the database work
core/              the rules, plain functions, no database, clock or model
db/                schema, migrations, seed
```

- An arrow goes down only. `core/` imports nothing from the layers above it. A lint rule checks this.
- `core/` gets the time as an argument, so tests can freeze it.

| Action | The one function | Used by |
|---|---|---|
| Find food | `svc/catalog.search` | `GET /api/restaurants`, `search_restaurants` |
| Change the cart | `svc/cart.put` | `POST /api/cart/items`, `add_to_cart` |
| Preview | `svc/order.preview` | `POST /api/orders/preview`, `preview_order` |
| Place | `svc/order.place` | `POST /api/orders`, yes button, `place_order` |
| Cancel, track | `svc/order.cancel`, `svc/order.track` | web, `cancel_order`, `track_order` |

## 4. One order, step by step

![One order: understand, search, show, add, preview, yes, place, stages, delivered](docs/diagrams/full-project/03-one-order.jpg)

**Dry run.** "Order something spicy under ₹300 that arrives in 30 minutes, no peanuts, I'm vegetarian." The dishes below are made up for the example.

| Step | Input | What code does | Result |
|---|---|---|---|
| 1 Read | the sentence | model fills fixed fields | spice high, max 300, ETA 30, avoid peanut, veg |
| 2 Search | those fields plus the profile | open places, ETA at most 30, guard on each dish | 6 places, 41 safe dishes |
| 3 Show | top 3 | prices read from the database | Paneer 65 ₹240, Chilli Gobi ₹190, Schezwan Dosa ₹160 |
| 4 Add | "the paneer" | guard again, set quantity 1 | cart ₹240 |
| 5 Preview | cart | save fingerprint, 10 minute id | `cnf_...`, ₹240, 28 min |
| 6 Yes | "haan kar do" | yes words match, gate opens | allowed |
| 7 Place | the id | five checks in one transaction | order saved, receipt signed |
| 8 Track | order id | stage from the clock | PLACED, then ACCEPTED at 60 s |

## 5. The confirmation id

![Four checks inside one database transaction, each with its own way to stop](docs/diagrams/full-project/04-confirmation.jpg)

- **What the fingerprint covers:** restaurant, dishes, quantities, prices, whose plate, address, menu data version.
- **Single use** comes from one SQL statement, not from an if:

```sql
update confirmations set used_at = now()
where id = $1 and user_id = $2 and used_at is null and expires_at > now()
returning fingerprint, step;
```

- If any later check fails, the transaction rolls back and nothing was ordered. A changed cart still needs a fresh preview.
- **Second yes:** when the total is above ₹2,000 or above the person's budget, the first id returns a second id and places nothing. The tool signature stays `place_order(confirmation_id)`.

## 6. The guard

![The guard: same words, allergen check, unknown check, diet check](docs/diagrams/full-project/05-guard.jpg)

- **Fail closed.** Missing allergen data counts as unsafe for someone with an allergy.
- **Evidence only adds danger.** The label, the dish name and the ingredients are joined together. If any one says peanut, it is peanut.
- **One way only.** Chat and tool inputs can make rules stricter. Making them looser needs the person's own profile page.

## 7. Genie: ask, act or wait

![Genie: refuse, ask once, act, preview, then a plain yes](docs/diagrams/full-project/06-ask-or-act.jpg)

- `place_order` is not in the model's tool list until a preview is shown and the next message is a plain yes.
- The yes button skips the model completely.

## 8. Hidden instructions

![Five layers between a poisoned menu and an order](docs/diagrams/full-project/07-hidden-instructions.jpg)

## 9. The Safe Table

![Safe Table: join, match, one plate each, everyone says yes, signed receipt](docs/diagrams/full-project/08-safe-table.jpg)

- Match score: `0.7 x lowest guest + 0.3 x average guest`. A worked example is in PLAN.md section 5.3.
- The receipt is signed with an Ed25519 key. The page shows the public key, so the signature can be checked without trusting our page.

## 10. Data model

![Tables: users, carts, confirmations, orders, receipts, parties and the catalogue](docs/diagrams/full-project/09-data-model.jpg)

Money is whole rupees (`int`). Times are `timestamptz`. Ids are random text with a short prefix (`usr_`, `ord_`). Catalogue field names may change after D-01, when we have seen the real file.

| Table | Columns | Rules |
|---|---|---|
| `users` | id, name, email (null for test users), pass_hash, diet, allergens text[], budget, kind (`person`, `eval`, `demo`), created_at | email unique, diet is one of four |
| `tokens` | hash (key), user_id, kind (`web`, `mcp`), expires_at, revoked_at | the token itself is never stored |
| `addresses` | id, user_id, label, line, city, lat, lng, is_default | one default per user |
| `restaurants` | id, name, city, lat, lng, cuisines text[], rating, opens, closes, desc_clean, desc_flag, data_ver | raw description stays in the data folder only |
| `dishes` | id, restaurant_id, name, price, veg, egg, jain, spice, allergens text[] (null means unknown), prep_min, rating, conflict | index on restaurant_id |
| `carts` | id, user_id, restaurant_id, party_id, state (`open`, `ordered`), updated_at | one open cart per user, by a partial unique index |
| `cart_items` | cart_id, dish_id, guest_id, qty | qty 1 to 20, unique per cart, dish and guest |
| `confirmations` | id, user_id, cart_id, fingerprint, total, step (1 or 2), expires_at, used_at | single use |
| `orders` | id, user_id, restaurant_id, party_id, confirmation_id, total, eta_min, address jsonb, placed_at, cancelled_at | confirmation_id unique, so one id can never make two orders |
| `order_items` | order_id, dish_id, guest_id, name, price, qty | name and price are copied, so old orders never change |
| `receipts` | id, order_id, body jsonb, sig, key_id | body has no allergy list, only rule counts and results |
| `parties` | id, code, host_id, city, state, closes_at | code is random and hard to guess |
| `party_guests` | id, party_id, name, diet, allergens text[], cap, yes_at, plate_hash | yes is cleared when plate_hash changes |
| `chats`, `messages` | ids, user_id, role, parts jsonb, tool trace, tokens, cost | feeds the trace strip and the eval cost |
| `rate_limits` | who, window, count | one row per person per window |
| `eval_runs` | id, model, commit, totals jsonb, cases jsonb, ran_at | the README table is made from this |

- **No stage column on `orders`.** The stage is worked out from `placed_at`, so it can never be stale.
- **Per-user isolation** is a `user_id` in every query of `svc/`, plus tests that try to read another person's rows.

## 11. Evals

![Evals: cases, a fresh user, Genie, database check, honest table, fix loop](docs/diagrams/full-project/10-evals.jpg)

## 12. Trade-offs

| Choice | What we get | What it costs | When we would change it |
|---|---|---|---|
| One app, not three services | One deploy, one set of rules, easy to explain | The parts cannot scale apart | Many teams or very uneven traffic |
| Confirmation id stored in the database, not a signed token | True single use, can be cancelled, short id | One extra read and write | Never for money |
| Stage from the clock, not a worker | Right after any sleep, no queue | Every order moves at the same pace | A real kitchen sending events |
| Catalogue kept in memory, filtered in code | The same guard for search and add, very fast | About 3,000 dishes per instance, reload on a new data version | Beyond about 100,000 dishes, move filters into SQL and keep the guard as the last check |
| Fail closed on unknown allergens | Nobody is told "safe" on a guess | Some fine dishes are hidden | Better data from restaurants |
| Rules in code, not in the prompt | Same answer every time, testable | More code than one long prompt | Never for safety |
| Bearer token for MCP, not OAuth | Exactly what the brief asks, works in Inspector and Cursor | Claude Desktop needs a small helper (`mcp-remote`) | After the contest, task L-02 |
| Postgres for rate limits, not Redis | One less service | One extra write per call | Thousands of calls a second |
| Lowest guest weighs 0.7 | Nobody is left with plain rice | The group's average favourite can lose | If tables ask for it, make it a slider |
| Browser speech for voice | Free, no audio stored by us | Best in Chrome, weaker elsewhere, and the browser's maker may process the sound | A hosted speech service |

## 13. What can go wrong, and what the person sees

| Failure | What happens |
|---|---|
| Model limit or outage | Next model in the list. If all fail, normal search and ordering by hand still work |
| Database asleep on first call | One retry, then a clear message with "Try again" |
| Dish price changed after preview | `CART_CHANGED`, a new preview with the new price |
| Restaurant closed in between | `RESTAURANT_CLOSED`, with open places that have a similar dish |
| Two taps on Place | One order. The second tap gets the same order id back with "already placed" |
| Live stream drops | The page reconnects and asks for the current stage |

## 14. Honest limits

- The server can prove an order was previewed and unchanged. It cannot prove a human read it when another assistant is in between.
- Safety is only as good as the restaurant's own data. The receipt says "checked against the menu data", not "safe to eat".
- The simulator is a demo clock. No food moves.
