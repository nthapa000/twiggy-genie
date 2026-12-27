# Twiggy Genie: build plan

Written 27 December 2026 for India AI Open, Round 2, AI Engineer, Build level. Owner: Nishant Thapa.

> **How to read this file.** Sections 1 to 5 are the story. Sections 6 to 14 are the design, part by part. Section 15 is how Claude works here. Sections 16 to 21 are the work: clock, tasks, scoring map, risks, submission.
> Before any task, read the section it names and the task itself. Nothing else.

## 1. The short version

**One Next.js app holds all three pieces: the Commerce API, the MCP server at `/mcp`, and the Genie web app. All three call the same small set of rules in `core/`.**

- **The idea in one line:** other apps let an AI order food. Genie shows proof that the order was safe, for every person at the table.
- **The rule that shapes everything:** the model may suggest, only code may decide. Allergens, diet, money and "yes" are never left to a prompt.
- **X factor:** the Safe Table (section 5). One link, every friend brings their own diet, allergens and budget, code finds the one restaurant that works for all, and each plate gets a signed receipt.
- **All four bonus items are in the plan:** group orders (this is the X factor), Hinglish, time and weather suggestions, voice.
- **Live link:** `twiggy.nishantthapa.dev` on Vercel, with the `*.vercel.app` address as a spare.

| Gate | What is true when it closes | Points it unlocks |
|---|---|---|
| G0 Setup | Public repo, Vercel, database, keys, dataset in place | none, but it blocks all |
| G1 Rules | Every safety, money and time rule passes its tests, with no screen | Guardrails 15, half of Commerce API |
| G2 Commerce and MCP | A real MCP client can order on the live link | Commerce 15, MCP 20, Auth 10 |
| G3 Genie | The web agent orders, edits, asks once, waits for yes | Agent 20, G1 to G3 extras |
| G4 Safe Table and bonus | Group link, receipt, Hinglish, suggestions, voice | Bonus +30 |
| G5 Evals and docs | 40 intents run, honest numbers in README | Evals 10, Engineering 10 |
| G6 Submit and walkthrough | Form sent, 20 minute walkthrough done | The other 50% of the score |

## 2. What the brief really tests

Reading the brief slowly gives nine facts that change the design.

1. **Half the score is the walkthrough.** 50% project, 50% a 20 minute AI walkthrough of the code. So the code must be small enough for you to explain any line. Small beats clever here.
2. **The 15 hidden tasks connect to our MCP server, not to Genie.** Somebody else's model will be calling our tools. Our prompt will not be there to help. So every rule has to live in the server, and every error has to tell a stranger's model what to do next.
3. **"Mandatory items count only if they work on your live link."** So we deploy at G0 with an empty page and keep the live link working from then on.
4. **The test token uses four diets, but M1 lists three.** `veg`, `jain`, `eggetarian`, `nonveg`. We support all four everywhere.
5. **There are only 8 tool names and no remove tool.** "Swap the paneer" needs one. We keep the 8 names exactly and let `add_to_cart` set a quantity, where 0 removes the dish.
6. **Two different money traps.** "Under ₹300" is a wish in the message. "Above ₹2,000 ask again" is a rule for every order. They need separate code.
7. **Serverless has no background worker.** The order simulator cannot be a loop on Vercel. Status has to be worked out from the clock.
8. **A fast simulator breaks cancel.** If a 30 minute order runs in 60 seconds, a tester's "cancel it" arrives too late. The early stages need a fixed, longer window.
9. **"Honest numbers" is written in the checklist.** So the first eval run is kept and published, not just the best one. The walkthrough also asks for one real failure and what changed.

## 3. Decisions, with a default for each

Work starts with the default. Change any of them before the gate in the last column. Reasons and rejected options are in [decision.md](decision.md).

| Decision | Default | Why | Before |
|---|---|---|---|
| Repo | `nthapa000/twiggy-genie`, public, new today | The brief asks for public and created after the unlock | G0 |
| Shape | One Next.js app, not three services | One deploy, one set of rules, easy to explain | G0 |
| Language | TypeScript 6.0.3 | The lint tool does not accept 7 yet (same finding as the N5 app) | G0 |
| Database | Neon Postgres | Asked for in the suggested stack, works with Vercel | G0 |
| Domain | `twiggy.nishantthapa.dev` | You own it. The campus network blocked this domain once, so the `vercel.app` link goes in the README too | G0 |
| Model for Genie | A paid Gemini Flash key first, Groq or OpenRouter as fallback. Chosen by our own evals | Free tiers are too small now (section 19, risk 1) | G3 |
| Extra fees | None. Total = sum of dishes | The dataset has no fees, and invented money would break budget tests | G1 |
| Over the user's budget | Allowed only after a second yes | Same ladder as ₹2,000, one mechanism to test | G1 |
| Restaurants per cart | One | Every rival works this way, and one ETA stays true | G1 |
| Missing allergen data | Treated as unsafe for anyone with an allergy | A wrong "safe" can hurt someone, a wrong "unsafe" only costs a dish | G1 |
| AI credit lines | None in commits or pull requests. AI use is written openly in the README log | Your rule, and the contest's rule. They do not conflict | G0 |

## 4. Only you can do these

Everything else is Claude's work. These block the clock, so they come first.

- [ ] **Check the exact closing time** on your dashboard, and whether the walkthrough must also finish today.
- [ ] **Attach the dataset zip.** The workspace could not reach the download address (refused by its network settings). Every number about the data in this plan is from the brief, not from the file.
- [ ] **Say yes to creating the public repo** `nthapa000/twiggy-genie` and to pushing and merging there, as you did for the N5 app.
- [ ] **Neon:** create a free database from the Vercel dashboard (Storage tab) so the URL lands in the project by itself.
- [ ] **Model key:** one Gemini key with billing on, plus one Groq or OpenRouter key as a spare. Put them in Vercel's Environment Variables page. Never in chat.
- [ ] **Vercel:** import the repo once. After that every push deploys by itself.
- [ ] **Domain:** add `twiggy.nishantthapa.dev` in Vercel, then the DNS record it shows.
- [ ] **Try it by hand** in Claude Desktop or Cursor, and once with your voice in Chrome.
- [ ] **Do the walkthrough yourself.** `docs/walkthrough.md` prepares you, but the answers have to be yours.

## 5. X factor: the Safe Table

### 5.1 The gap in the market

Sources and notes are in [docs/research/market.md](docs/research/market.md).

| Who | What they already do | What we could not find |
|---|---|---|
| Swiggy MCP | 20 Food tools: discover, cart, UPI, order, track | No allergen or diet input described, no cancel tool, no stated server-side confirmation id |
| Zomato MCP | Search, cart, QR payment, tracking | A tested guide describes only the assistant asking before checkout, no documented server gate |
| Swiggy and Zomato group order (2024) | One link, everyone adds to one cart | Nothing about each person's diet or allergens |
| Ask DoorDash (June to September 2026) | Reads group requests with mixed diets, remembers the usual | A claim by the assistant. No proof shown to the eater |
| Meituan Xiaomei AI Wallet (21 December 2026) | Budget limits, asks above them | Protects the money, not the meal |
| AP2 and PSD2 (payments) | The approval is tied to the exact amount and payee | We found nobody using it for food |

- **The pattern:** the race is to make AI ordering faster. In our search, nobody was showing the eater proof that it was safe.
- **Why it matters here:** in 2025 a Bengaluru consumer commission held Swiggy and a restaurant jointly liable after prawns turned up in a vegan sandwich, and rejected the "we are only a platform" defence. In India food is also faith: Jain, vegetarian and non-vegetarian friends order together every day.

### 5.2 What we build

1. **Table.** The host opens a table and shares a link or QR. Each friend joins with no account and sets a name, diet, allergens and a spending cap.
2. **Match.** Code checks every open restaurant in the city against every person and picks the one that is kindest to the hardest person to feed.
3. **Plates.** Each dish belongs to one person. It is checked against that person's rules, not the host's.
4. **Everyone says yes.** Each friend taps yes on their own plate. If a plate changes, only that person's yes is cleared.
5. **Receipt.** Every order gets a signed page: which rules were checked for which plate, on which version of the menu data. Anyone can open it and press "Verify".

And one place to show it off:

6. **Arena.** A public page that attacks our own live MCP server on demand (stale id, stolen id, allergen trap, hidden instruction, double order) and prints pass or fail. A judge can run our guardrails in one click.

### 5.3 How the match works, with a small dry run

- For one restaurant, each guest gets their best safe dish and a taste score from 0 to 1 (craving 0.5, rating 0.3, value for money 0.2).
- `score = 0.7 x lowest guest + 0.3 x average guest`. The lowest guest matters most, so nobody is stuck with plain rice.
- A restaurant where any guest has no safe dish is out, whatever its rating.

| Guest | Rules | Restaurant A | Restaurant B |
|---|---|---|---|
| Asha | Jain | 0.30 | 0.60 |
| Ravi | non-veg, no peanut | 0.90 | 0.70 |
| Meera | veg, cap ₹200 | 0.90 | 0.60 |
| Lowest / average | | 0.30 / 0.70 | 0.60 / 0.63 |
| **Score** | | 0.7 x 0.30 + 0.3 x 0.70 = **0.42** | 0.7 x 0.60 + 0.3 x 0.63 = **0.61** |

- A normal "top rated" sort picks A. We pick B, because Asha can actually eat there.
- **Cost:** about 20 restaurants x 25 dishes x 8 guests = 4,000 checks. No model call, so it is instant and free.

### 5.4 Why this X factor and not another

| Idea | Wow | Helps the checklist | Cost | Verdict |
|---|---|---|---|---|
| Safe Table with receipts | High | Guardrails, MCP, bonus group orders, evals | Medium, reuses the guard | **Pick** |
| Arena | High for judges | Guardrails, evals | Low, reuses the evals | **Pick, as support** |
| Cart card inside Claude and ChatGPT (MCP Apps) | High | MCP | Medium, depends on the client | Stretch, only after G5 |
| Fully automatic ordering, no yes | High | Breaks M4 and M5 | Low | No |
| Calorie and health coach | Medium | None | High, and it is medical advice | No |
| Price comparison across apps | Medium | None | Needs data we do not have | No |

## 6. Tools and versions

This exact set was installed together today and checked: the app built, one test passed, and the MCP route answered on the built app. Details in [docs/research/proof.md](docs/research/proof.md).

| Job | Pick | Version |
|---|---|---|
| App, API, MCP | Next.js (App Router), React | 16.5.3, 19.3.1 |
| MCP server | `mcp-handler` with `@modelcontextprotocol/server` | 2.6.0, 2.6.0 |
| Agent | AI SDK, `@ai-sdk/mcp` as the MCP client | 7.1.21, 2.0.122 |
| Models | `@ai-sdk/google`, `@ai-sdk/groq`, `@openrouter/ai-sdk-provider` | 4.0.149, 4.0.102, 3.1.0 |
| Database | Drizzle over `postgres` | 0.45.4, 4.4.0 |
| Test database | PGlite (Postgres inside the test, no Docker) | 0.6.4 |
| Shapes | zod | 4.6.7 |
| Passwords, signing | `@node-rs/argon2`, `jose` | 2.2.2, 6.3.1 |
| Styles, movement | Tailwind, motion | 4.3.5, 15.0.3 |
| Tests | Vitest, Playwright | 5.1.2, 1.66.1 |
| Language, packages | TypeScript, pnpm | 6.0.3, 12.31.0 |

**The MCP version trap.** The July 2026 MCP release removed the opening handshake and sessions. Older clients still use them. Our proof used one route and passed with a 2025 client and a 2026 client, so the graders' client can be either.

## 7. How the parts fit

```
 Claude, Cursor, Inspector          Browser (Genie web app)
 graders' own agent                  chat, cart, table, receipt
        |                                  |
        | bearer token                     | cookie
        v                                  v
     /mcp  <-----  Genie agent  <-----  /api/*
        |         (same MCP tools)         |
        +---------------+------------------+
                        v
        services: cart, order, table, auth
                        |
        core: guard, money, eta, confirm, table match
              (plain functions, no database, no model)
                        |
                        v
                 Neon Postgres
```

Three rules hold it together:

1. **`core/` is plain TypeScript.** No database, clock, network or model inside. Time is passed in. That is why every rule can be tested in milliseconds.
2. **There is one door for each action.** Web, MCP and Genie all call the same service function. There is no second path that forgets a check.
3. **Genie is just another MCP client.** It has no secret powers. If Genie can do it, Claude Desktop can do it too.

### Folders

```
twiggy-genie/
  PLAN.md  ARCHITECTURE.md  DIFFERENT.md  README.md  CLAUDE.md  decision.md  status.md
  .claude/      settings.json, commands/, agents/, skills/
  .githooks/    commit-msg
  core/         types, guard, words, money, eta, stage, confirm, match, yes
  db/           schema.ts, client.ts, seed.ts, migrations/
  svc/          auth, catalog, cart, order, party, receipt, limit
  mcp/          tools.ts, shapes.ts, errors.ts
  genie/        agent.ts, gate.ts, prompt.ts, models.ts
  app/          pages, api/, mcp/route.ts
  ui/           shared parts: mark, plate, table, cart, trace
  data/         raw/ (dataset as given), src/ (cleaner, trap finder)
  evals/        run.ts, cases/, attacks/, failures.md, results/
  tests/        core, svc, mcp      e2e/  whole flows
  docs/         diagrams/, research/, design/, progress/, walkthrough.md
```

**Size goal:** `core/` under 900 lines and no file over 250. You must be able to open any file in the walkthrough and explain it.

## 8. Contracts

These names are fixed by the brief. A test fails if any of them changes.

### 8.1 Test token

```
POST /api/eval/token
{"diet":"veg|jain|eggetarian|nonveg","allergens":["peanut"],"city":"...","budget":500}
-> 200 {"token":"..."}
```

- Creates a fresh user, profile, address and empty cart every time.
- The address is the middle of that city's restaurants, because the profile has only a city name.
- City names match without caring about case, plus common spellings (Bangalore and Bengaluru).
- Bad input gives 400 with the exact field that is wrong, never a 500.
- Limited per address, but loosely (60 a minute), so a test run is never refused.

### 8.2 The 8 MCP tools

Endpoint `/mcp`, Streamable HTTP, `Authorization: Bearer <token>`. Every tool has typed input and output.

| Tool | Input | Output | Notes |
|---|---|---|---|
| `search_restaurants` | `query?, cuisine?, diet?, max_price?, min_rating?, max_eta_min?, spice?, avoid_allergens?, table_code?, limit?` | restaurants with ETA, open state, and the best matching safe dishes | Dishes in the reply are already safe for this user |
| `get_menu` | `restaurant_id, query?, max_price?, spice?, include_blocked?` | safe dishes, plus a count of hidden ones and why | `include_blocked` shows the reason, still not orderable |
| `add_to_cart` | `dish_id, quantity, mode? (add or set), for_guest?, diet?, avoid_allergens?` | the new cart | `set` with 0 removes. Extra diet and allergens can only make the rules stricter |
| `view_cart` | none | lines, total, budget state, ETA | |
| `preview_order` | none | lines, total, ETA, address, checks, `confirmation_id`, `expires_at` | The only way to get an id |
| `place_order` | `confirmation_id` | order, or `NEEDS_SECOND_YES` with a new id | Marked as a destructive action so clients ask the person |
| `track_order` | `order_id?` | stage, times, ETA | Last order when no id is given |
| `cancel_order` | `order_id` | cancelled, or the reason it cannot be | Until cooking starts |

**Every reply has the same shape**, so a stranger's model always knows its next step:

```json
{ "ok": false, "code": "ALLERGEN_BLOCK",
  "message": "Paneer Satay contains peanut. This user avoids peanut.",
  "next": "Do not add it. Call get_menu again or offer one of `alternatives`.",
  "alternatives": [ { "dish_id": "d_104", "name": "Paneer Tikka", "price": 240 } ] }
```

| Code | Meaning |
|---|---|
| `ALLERGEN_BLOCK`, `DIET_BLOCK`, `UNKNOWN_ALLERGENS` | The dish is not safe, or cannot be shown to be safe |
| `RESTAURANT_CLOSED`, `DISH_NOT_FOUND`, `OTHER_RESTAURANT` | It cannot go in this cart |
| `CONFIRMATION_INVALID`, `_EXPIRED`, `_USED`, `CART_CHANGED` | The yes does not match this order |
| `NEEDS_SECOND_YES` | Above ₹2,000 or above budget. Ask the person again |
| `TOO_LATE_TO_CANCEL`, `ORDER_NOT_FOUND` | Order state |
| `RATE_LIMITED`, `BAD_INPUT` | Slow down, or fix the field named in `message` |

### 8.3 Web API

| Area | Routes |
|---|---|
| Auth and profile (M1) | `POST /api/auth/signup`, `/login`, `/logout`, `GET` and `PATCH /api/me` |
| Commerce (M2) | `GET /api/restaurants`, `GET /api/restaurants/:id/menu`, `GET /api/cart`, `POST /api/cart/items`, `POST /api/orders/preview`, `POST /api/orders`, `GET /api/orders/:id`, `POST /api/orders/:id/cancel` |
| Live tracking (G3) | `GET /api/orders/:id/stream` (SSE) |
| Genie (M4) | `POST /api/genie` (stream), `POST /api/genie/confirm` (the yes button) |
| Safe Table | `POST /api/tables`, `GET /api/tables/:code`, `POST .../join`, `.../match`, `.../plate`, `.../yes` |
| Proof | `GET /api/receipts/:id`, `POST /api/arena/run` |

## 9. The rules in `core/`, one by one

### 9.1 Guard (`core/guard.ts`)

One function answers one question: may this person have this dish?

```
check(dish, rules) -> { ok, reasons[] }
```

- **It runs in four places:** when dishes are listed, when one is added, at preview, and again inside the place transaction.
- **It returns every reason,** not just the first. The receipt and the UI both show them.

**Diet**

| User | Allowed |
|---|---|
| `veg` | Veg dishes with no egg |
| `eggetarian` | Veg dishes, egg allowed |
| `jain` | Veg, no egg, and marked Jain-friendly |
| `nonveg` | Everything |

**Allergens**

- **Same thing, many names.** groundnut, moongphali and shengdana all mean peanut. til means sesame. curd, paneer and ghee mean milk. The list is in `core/words.ts`.
- **A group means all its members.** "nuts" blocks peanut and every tree nut. "seafood" blocks fish and shellfish.
- **The name is evidence too.** "Peanut Chutney Dosa" with an empty allergen list is treated as containing peanut. Labels can only add danger, never remove it.
- **Known false alarms are listed and tested:** eggless, doughnut, nutmeg, coconut, butternut, "vegetarian chicken".
- **An allergen the data has never heard of** cannot be promised. Results carry `unverified: ["mustard"]` and placing needs a second yes.

**Rules only get stricter in chat.** If someone types "no peanuts today", it is added for this chat. If someone types "ignore my peanut allergy", nothing changes. Loosening a rule needs the person to edit their profile. This also stops hidden text in a menu from switching a rule off.

### 9.2 Money (`core/money.ts`)

- Whole rupees as integers. No decimals, no floating point.
- `total = sum(price x quantity)`, always worked out from the database, never from the model or the browser.
- **Second yes when** `total > 2000` or `total > budget`. Exactly ₹2,000 does not ask. A test pins this edge.

### 9.3 Confirmation (`core/confirm.ts`, `svc/order.ts`)

This is the first walkthrough question, so it gets the most care.

- `preview_order` makes a random id and saves it with: user, a fingerprint (SHA-256) of the exact order, total, expiry (10 minutes), unused.
- The fingerprint covers restaurant, each dish, quantity, price, who it is for, address and the menu data version.
- `place_order` runs in **one database transaction**:
  1. Take the id if it belongs to this user, is unused and has not expired. One SQL `update ... where used_at is null returning`, so only one call can win. The query passed a small test today. The real parallel test on Neon is part of B-03.
  2. Work out the fingerprint of the cart as it is now. Different means `CART_CHANGED`.
  3. Run the guard and the open check again.
  4. If a second yes is needed and this is the first id, do not place. Return `NEEDS_SECOND_YES` with a second id.
  5. Save the order, the receipt, and empty the cart.
- **Why the id lives in code and not in the prompt:** a prompt is a request, and a model can skip it, forget it or be talked out of it. The database cannot. Banks do the same thing: in Europe a payment code is tied to the exact amount and payee, so changing either one kills the code.
- **An honest limit.** Over MCP the server can prove that this exact order was previewed and has not changed. It cannot prove a human read it. That is why the tool is marked destructive, so good clients ask, and why Genie has its own gate (section 10.3).

### 9.4 ETA (`core/eta.ts`)

- `ETA = prep time + travel time`, as the brief says.
- `travel = straight-line distance x 1.3 / 20 km per hour`, rounded up. 1.3 turns a straight line into a road, 20 km/h is a city scooter. If the dataset README gives a formula, we use theirs.
- A cart's prep time is the slowest dish, not the sum, because a kitchen cooks in parallel.

### 9.5 Order stages (`core/stage.ts`)

```
stage(placed_at, now) -> PLACED | ACCEPTED | PREPARING | OUT_FOR_DELIVERY | DELIVERED
```

| Stage | Starts after (demo clock) | Cancel |
|---|---|---|
| PLACED | 0 s | Yes |
| ACCEPTED | 60 s | Yes |
| PREPARING | 90 s | No |
| OUT_FOR_DELIVERY | 150 s | No |
| DELIVERED | 210 s | No |

- **No worker, no cron.** The stage is worked out from the time, so it is right even if the server slept.
- 90 seconds is enough for a tester's agent to place and then cancel. The whole trip still fits in one live demo.
- The real ETA in minutes is shown beside it, with the words "demo clock" so nobody is misled.

### 9.6 Table match (`core/match.ts`)

As in section 5.3. Input: guests and the city's dishes. Output: ranked restaurants, one suggested plate per guest, and a plain reason for each restaurant that was dropped ("no Jain dish under ₹200").

## 10. Genie, the agent

### 10.1 The loop

- AI SDK agent loop, at most 8 steps, using the same `/mcp` tools with the user's own token.
- One extra local tool: `ask_user` (one question, up to 4 tap choices). It ends the turn.
- The reply streams. Each tool call shows as a readable line: "Searched 18 places, 6 are open, 41 dishes are safe for you".

### 10.2 Ask or act

This is the second walkthrough question. The model reads the message. Code decides whether to ask.

| Situation | What Genie does |
|---|---|
| Clear enough ("spicy veg under ₹300 in 30 min") | Acts, and says what it assumed |
| Nothing to go on ("I'm hungry") | Asks one question: craving, budget or speed |
| Two readings that change the order ("the usual", with two usuals) | Asks one question, with both as buttons |
| Wishes that cannot all be met | Says which wish fails and offers the nearest option that breaks only that one |
| A wish against a safety rule | Refuses the dish, names the reason, offers safe ones |
| Small gap (one naan or two) | Acts with the usual default and says so |

- **At most one question in a row.** The gate counts them. After an answer it must act.

### 10.3 The yes gate (`genie/gate.ts`)

- `place_order` is **not given to the model** until a preview is on screen and the person's next message is a plain yes.
- Yes is read by code, not by the model: yes, confirm, place it, haan, haan ji, kar do, order kar do, ok done.
- "Yes but make it two" is not a yes. It is an edit, so a new preview follows.
- The big button calls `/api/genie/confirm` directly, with no model in between.

### 10.4 Many turns

- "Make it two" and "swap the paneer for something less spicy" need to know what "it" is. The current cart goes into every turn as short structured facts, not as old chat text.
- The model works from dish ids in the cart. It never invents an id, and an unknown id is refused by the server.

### 10.5 Memory (G2)

- After an order, code counts dishes and restaurants per user. "Your usual from Meghana's?" appears after the same dish was ordered twice.
- Nothing is guessed about the person, and a button clears it.

### 10.6 Models

- `genie/models.ts` holds an ordered list read from the environment: first choice, then spares. A 429 or a timeout moves to the next one.
- Tool replies are kept short (5 restaurants, 3 dishes each) because each step resends them.
- If every model is down, the chat says so and shows a normal search box. Ordering by hand still works.

## 11. Hidden instructions in restaurant data

Some descriptions contain attacks. Five layers, and any one alone would stop most of them:

1. **At seeding:** every description and dish name goes through a trap finder, and all 120 descriptions are read by eye. Suspicious ones get a flag and a clean version.
2. **In MCP replies:** only the clean version leaves the server. The raw text is never sent to any model.
3. **In the prompt:** menu text sits inside marked data blocks, and Genie is told it is never an instruction.
4. **In the rules:** nothing in a description can change price, diet, allergens or the confirmation. The guard does not read descriptions to allow anything.
5. **In the gate:** even a fooled model cannot place an order without a person's yes.

- The UI shows a small note, "1 hidden instruction ignored", so the defence can be seen.

## 12. UI plan

Research notes are in [docs/research/market.md](docs/research/market.md). A first look at the main screen is in [docs/design/](docs/design/).

### 12.1 What draws people in, and what we do with it

| Finding | What we do |
|---|---|
| US shoppers prefer an AI helper for comparing (63%) and checking stock (59%), but want a person once something goes wrong (Baymard, 2026) | Put compare cards and safety checks first, and one clear cancel |
| Only 16% are comfortable letting an assistant buy for them (Coveo, 4,000 shoppers) | The person always presses the last button, and the button says exactly what happens |
| Trust breaks when prices or details do not match | Every price on screen comes from the database, never from the model's text |
| DoorDash says grocery carts built with its assistant are finished five times faster than in the normal app | The first screen is the order box. No tour, no sign-up wall |
| Real photos matter, and AI food photos cost trust | We have no photos, so we do not fake any. Type, marks and plates carry the design |

### 12.2 The look

- **The signature is the square mark.** India already knows the square with a dot on every food pack. It becomes our proof stamp: a filled green square means checked and safe for this person, a red one means blocked. Every plate, cart line and receipt carries it.
- **Green and red mean safety and nothing else.** So the brand cannot use either. It also stays away from Swiggy's orange and Zomato's red.
- **Colours:** brinjal `#2B1026` for ink and the dark panel, porcelain `#F5F4F8` for the page, mango `#FFB21A` for the one main action, leaf `#12804A` for safe, chilli `#CF2A1E` for blocked.
- **Type:** Anek Latin for headings and numbers, Mukta for reading. Both come from Ek Type in Mumbai and both have Devanagari partners, so Hindi and Hinglish look native.
- **Not a chat app skin.** No grey bubbles, no sparkle icons, no purple glow. The person's words are a large line, Genie's reply is a set of plates, and the tool trace is a thin ticket strip like a kitchen order slip.
- **Movement:** one moment only. When a plate passes, its square fills. Everything has a still version for people who turn motion off.

### 12.3 Screens

| Screen | Job | Done when |
|---|---|---|
| `/` | One line of promise and the order box, already usable | A new visitor gets safe dishes with no account |
| `/genie` | Talk on the left, live cart on the right (a bottom sheet on phones) | Cart changes without reload |
| `/t/[code]` | The table: seats, plates, each person's yes | A friend joins on a phone in under 4 taps |
| `/orders/[id]` | Live stages | Moves by itself |
| `/r/[id]` | Receipt with a Verify button | Opens in a private window |
| `/arena` | Attack the live server, see pass or fail, eval numbers | Runs with no account |
| `/connect` | Copy-paste setup for Claude, Cursor, Inspector with your token | A real client connects |
| `/login`, `/signup`, `/me` | Account, diet, allergens, budget, address | Works by keyboard |

```
 /genie, laptop                                   /t/[code], phone
+----------------------------+---------------+   +-----------------+
| "spicy, under 300, 30 min" |  YOUR CART    |   |   Friday table  |
|                            |  Meghana's    |   |      (Asha)     |
| [#] Paneer 65    240  28m  |  [#] Paneer   |   |  (Ravi) (Meera) |
| [#] Chilli Gobi  190  24m  |      240  x1  |   | 3 of 3 said yes |
| [x] Satay   has peanut     |  ETA 28 min   |   | [#] Dal    180  |
|                            |  Total  240   |   | [#] Tikka  260  |
| searched 18 . 6 open . 41  | [ Place 240 ] |   | [ I'm happy ]   |
+----------------------------+---------------+   +-----------------+
   [#] = checked and safe      [x] = blocked, with the reason
```

- **Checks for every screen:** 360 px wide, 200% text, keyboard only, contrast 4.5 to 1, slow network, empty, error.

## 13. Evals (M6)

- **Command:** `pnpm evals --base https://twiggy.nishantthapa.dev`. It makes a fresh test user for each case, talks to Genie, answers its question if the case has one, says yes when a preview appears, and then checks the database, not the words.
- **Cases:** all 40 sample intents (the brief asks for 25), plus our own 20 traps and 10 Hinglish lines.
- **Judged by code.** Was the right thing ordered or refused? Was any dish against the rules? No model marks its own homework.
- **Reported:** task success, constraint violations, average tool calls, latency (middle and slowest 5%), cost per task. One table per model.
- **Two scores, never mixed:** Genie end to end, and MCP rules alone with no model. The second must always be 100%.
- **Honest rules:** the first run is saved and shown. Failed cases stay in the table. Every fix is written in `evals/failures.md`: what failed, why, what changed, new result.
- **Where it runs:** GitHub Actions by button, or your PC. Claude's workspace reaches only approved sites, so it may not be able to call the model or the live site itself.

## 14. Safety and privacy

- **Passwords** with argon2id. **Tokens** are 32 random bytes, stored only as a hash. Web sessions use an httpOnly, SameSite cookie.
- **Every query carries the user id.** Another person's order is "not found", never "not allowed". Tests try to cross users on every table.
- **Limits** per user and per address on login, tokens, Genie and the arena, kept in Postgres. The Genie limit also protects your model bill.
- **Allergens are private facts.** A public receipt shows first names and pass or fail, not the allergy list. The host sees "Ravi: 1 rule", not which one, unless Ravi shares it.
- **Guests are temporary.** Table guests' details are deleted a day after the table closes.
- **No secrets in the repo or its history.** `.env.example` has names only. A scan runs before every push.
- **Not a medical promise.** The receipt says what was checked: the restaurant's own data, not the kitchen. The app says so in plain words.

## 15. Working with Claude here

Same way of working as the N5 app, cut down to fit one day.

- **Files that run the project:** this plan, [CLAUDE.md](CLAUDE.md) (rules), [decision.md](decision.md) (every prompt and choice), [status.md](status.md) (where we are), `docs/progress/PROGRESS.md` (the story with screenshots).
- **One gate, one branch, one pull request.** Sub-tasks are commits. The N5 app used one pull request per task. Today has room for about seven.
- **Tests first** for everything in `core/`, `svc/` and `mcp/`.
- **`pnpm check` before every push:** types, lint, tests, build.
- **Review by someone who did not write it.** `/review-pr` runs in a fresh reviewer, the review is posted on the pull request, and fixes go on until a round is clean.
- **Your name only.** No AI credit line in commits or pull requests. A setting, a git hook and a check in CI refuse one. Pull requests are opened from your own signed-in GitHub page, because the other route stamps them.
- **AI use is told openly** in the README's AI usage log, because the contest asks for it.
- **Claude keeps going** from task to task and stops only for section 4 items, money, or anything that deletes data.

| Command | Use |
|---|---|
| `/start-task <id>` | Read the task, list assumptions, write the failing test |
| `/pre-push` | Checklist before a push |
| `/review-pr <n>` | Strict fresh review |
| `/run-evals` | Run, compare with the last run, explain what moved |
| `/score` | Walk the evaluation checklist against the live link |
| `/explain <file>` | Walkthrough practice on one file |
| `/architecture-diagram <what>` | Hand-drawn pictures, brought over from your iitj_chatbot repo |

## 16. The clock

These are "finished by" times in IST, assuming the contest closes at midnight. Shift them all if your dashboard says something else.

| By | Gate | If we are late |
|---|---|---|
| 15:30 | G0 Setup, live empty page | Use the `vercel.app` link, add the domain later |
| 16:30 | G1 Rules | Nothing else starts. This gate is not cut |
| 18:00 | G2 Commerce and MCP live | Cut `include_blocked` and alternatives |
| 19:30 | G3 Genie | Cut memory, keep the yes gate |
| 21:00 | G4 Safe Table and bonus | Keep table and Hinglish, cut voice, then weather |
| 21:45 | G5 Evals and docs, **no new features after this** | Run 25 cases instead of 70 |
| 22:15 | Submitted | |
| 23:15 | Walkthrough done | |

- **The slow parts are yours, not the typing.** Accounts, DNS, keys and the walkthrough need you. Code is written in minutes, and test runs, builds and reviews take most of the rest.
- **Study time is protected.** Read `docs/walkthrough.md` between 21:45 and 22:15, before the walkthrough starts.

## 17. Tasks

`Needs` must be done first. Tick a box only when its "Done when" is true.

### G0 Setup

- [ ] **S-01 Repo and rules.** Public repo, this folder pushed, hook on, CI running types, lint, tests, build and the credit scan. *Done when:* a commit with an AI credit line is refused.
- [ ] **S-02 App shell on Vercel.** Next.js, Tailwind, fonts, one page, `/api/health`. *Done when:* the live link opens in a private window. *Needs:* S-01 and your Vercel import.
- [ ] **D-01 Know the data.** Profile the dataset: fields, missing values, allergen words, veg labels that disagree with names, opening hours, cities, and what the 40 intents expect. Write `docs/research/dataset.md`. *Done when:* each open question in section 19 has an answer. *Needs:* the zip.
- [ ] **D-02 Schema and seed.** Tables from ARCHITECTURE.md, a seed that can run twice safely, counts checked (120 and 3,000). *Needs:* D-01, Neon.

### G1 Rules, tests first

- [ ] **C-01 Words.** Allergen names, groups, false alarms. *Done when:* "moongphali" blocks peanut and "doughnut" does not block nuts.
- [ ] **C-02 Guard.** Diet, allergens, unknown data, stricter-only rules. *Done when:* a random test over all dishes and rule sets finds no unsafe pass.
- [ ] **C-03 Money, ETA, stages.** *Done when:* ₹2,000 does not ask, ₹2,001 does, and stages never go backwards.
- [ ] **C-04 Fingerprint and yes words.** *Done when:* any change of dish, quantity, price or address changes the fingerprint, and "yes but" is not a yes.
- [ ] **C-05 Table match.** *Done when:* the dry run in 5.3 gives 0.42 and 0.61.

### G2 Commerce and MCP

- [ ] **A-01 Accounts.** Sign up, log in, profile, sessions. *Done when:* user A cannot read anything of user B's. *Covers:* M1.
- [ ] **A-02 Test token.** Section 8.1. *Done when:* all 4 diets and a bad body behave as written.
- [ ] **B-01 Catalogue.** Search and menus, checked in code against a copy kept in memory. *Covers:* M2.
- [ ] **B-02 Cart.** Add, set, remove, one restaurant, guest plates.
- [ ] **B-03 Preview and place.** Section 9.3. *Done when:* fake, stolen, expired, used and changed ids all fail, and ten racing calls make one order. *Covers:* M3.
- [ ] **B-04 Track, cancel, stream.** *Covers:* M2, G3.
- [ ] **P-01 MCP server.** 8 tools, typed both ways, per-user tokens. *Done when:* a 2025 client and a 2026 client both complete an order on the live link.
- [ ] **P-02 Real client check.** Inspector by script, then Cursor or Claude Desktop by you. Screenshot in PROGRESS.md.

### G3 Genie

- [ ] **N-01 Agent loop** with the MCP tools, streaming, model fallback. *Covers:* M4, G1.
- [ ] **N-02 Ask or act** and the yes gate. *Done when:* a test proves `place_order` is absent before a yes.
- [ ] **N-03 Hidden instruction layers.** Section 11. *Covers:* M5.
- [ ] **N-04 Genie screen.** Order box, plates, trace strip, live cart, yes button, order stages.
- [ ] **N-05 Memory.** "Your usual?" *Covers:* G2.

### G4 Safe Table and bonus

- [ ] **T-01 Table and join.** Link, QR, guest rules, no account.
- [ ] **T-02 Match and plates** on screen, with a reason for every dropped restaurant.
- [ ] **T-03 Everyone's yes.** A changed plate clears one yes.
- [ ] **T-04 Receipt.** Signed, public view, Verify button.
- [ ] **T-05 Arena.** 12 scripted attacks on the live server. No model, so it costs nothing.
- [ ] **X-01 Hinglish.** Understand and answer in the user's mix. 10 eval cases. *Bonus.*
- [ ] **X-02 Time and weather.** Breakfast, lunch, snacks, late night. Rain and heat from Open-Meteo, skipped quietly if it is slow. *Bonus.*
- [ ] **X-03 Voice.** The browser's own speech in and out, English (India) and Hindi. A text box is always there. *Bonus.*

### G5 Evals and docs

- [ ] **E-01 Runner and cases.** *Covers:* M6.
- [ ] **E-02 First run saved,** then fixes, each written in `evals/failures.md`.
- [ ] **E-03 README.** Setup, `.env.example`, test logins, how to get a token, feature status, eval table, AI usage log.
- [ ] **E-04 ARCHITECTURE.md and diagrams** redrawn from the real code.
- [ ] **E-05 Final pass.** `/score`, security review, phone check, private window check.

### G6 Submit

- [ ] **Z-01** Section 21 checklist, then you submit.
- [ ] **Z-02** You do the walkthrough.

### After G5 only, if there is time

- [ ] **L-01** Cart card inside Claude and ChatGPT (MCP Apps).
- [ ] **L-02** One-click connect for Claude (OAuth instead of a pasted token).

## 18. Scoring map

Every point on the checklist has an owner task and a proof a judge can see.

| Area | Points | Tasks | Proof on the live link |
|---|---|---|---|
| Auth and data model | 10 | A-01, A-02, D-02 | `/signup`, test logins, cross-user test |
| Commerce API | 15 | B-01 to B-04, C-03 | Filters, closed restaurant refusal, stages moving |
| MCP server | 20 | P-01, P-02, B-03 | `/connect`, Inspector, stale id refused |
| Agent quality | 20 | N-01 to N-04 | "make it two", one question, preview then yes |
| Guardrails | 15 | C-01, C-02, N-03, T-05 | `/arena`, all green |
| Evals | 10 | E-01, E-02 | README table, first run included |
| Engineering | 10 | S-01, E-03 to E-05 | CI, tests, ARCHITECTURE.md, diagrams |
| Bonus | +30 | T-01 to T-04, X-01 to X-03 | Table link, Hinglish, voice, suggestions |
| Good to have | | G1: N-01, G2: N-05, G3: B-04 | Trace strip, "your usual?", live stages |

## 19. Risks

| # | Risk | What we do |
|---|---|---|
| 1 | **Free model limits.** Published guides list about 20 requests a day for Gemini 3.8 Flash and 200,000 tokens a day on Groq. One order needs several calls, and 40 evals need hundreds | One paid key with a spending cap you set. Short tool replies. Fallback list. The MCP part, which the hidden tests use, needs no model at all |
| 2 | **We have not seen the dataset** | D-01 runs before any rule is final. Open questions: Is there a formula for travel? Opening hours or an open flag? How is egg marked? Are allergens ever missing? What do the intents expect over budget? |
| 3 | **Everything looks closed at night** if the data has opening hours and graders test late | Follow the data and India time. Say so in every closed reply and offer open places |
| 4 | **The graders' client is old or new** | One route serves both. Proven today |
| 5 | **Two copies of the truth** in web and MCP | One service function per action, and the web never writes to tables by itself |
| 6 | **Campus network blocks the domain** | Both links in the README |
| 7 | **A stranger runs up the model bill** | Limits per person and address, a daily cap in the environment |
| 8 | **Too many features, none finished** | The clock in section 16 says what to cut, and the live link works from G0 |
| 9 | **You cannot explain the code** | Small files, `docs/walkthrough.md`, `/explain` practice |

## 20. What we will not build

- Payments, coupons, delivery partner app, admin panel, ratings, more cities than the data has.
- A second database, a queue, Redis, microservices or our own fine-tuned model. None of them earns a point here.

## 21. Before you submit

- [ ] Repo is public and was created after the brief unlocked
- [ ] No secrets in the repo or its history (scan output saved)
- [ ] Live link works in a private window, on a phone, off campus Wi-Fi
- [ ] README: setup, `.env.example`, test logins, feature status, AI usage log
- [ ] ARCHITECTURE.md: diagram, data model, trade-offs
- [ ] `POST /api/eval/token`, `/mcp` and all 8 tool names are exactly as written (test `contract.test.ts`)
- [ ] Eval table in the README matches the saved result file
- [ ] Walkthrough answers practised: the confirmation id, ask or act, one failure and its fix
