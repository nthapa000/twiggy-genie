# Twiggy Genie

Order food by chatting, on the web or from any AI assistant over MCP. Code, not the model, checks every order against your diet, allergies and budget. India AI Open, Round 2, AI Engineer, Build level.

- **Live:** https://genie.nishantthapa.dev
- **MCP server:** `https://genie.nishantthapa.dev/mcp` (Streamable HTTP, bearer token)
- **More:** [PLAN.md](PLAN.md) | [ARCHITECTURE.md](ARCHITECTURE.md) | [DIFFERENT.md](DIFFERENT.md)

![The order screen, design drawing](docs/design/genie-laptop.png)

## Try it

| Who | How |
|---|---|
| Quick look | Open the live link and type what you want. Log in only to place the order |
| Your own profile | Sign up on the site with any email and a password of 10 characters or more. No mail is sent |
| A grader's script | Get a test token, below |
| Cursor or Claude Desktop | Open the Connect page and copy the settings it shows |

### Test token

```bash
curl -X POST https://genie.nishantthapa.dev/api/eval/token \
  -H 'content-type: application/json' \
  -d '{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}'
```

- Returns `{"token":"..."}`. Every call makes a fresh test user.
- `diet` is `veg`, `jain`, `eggetarian` or `nonveg`.
- Send it to `/mcp` as `Authorization: Bearer <token>`.

### MCP tools

`search_restaurants`, `get_menu`, `add_to_cart`, `view_cart`, `preview_order`, `place_order`, `track_order`, `cancel_order`

`place_order` works only with the confirmation id from `preview_order`.

## What it does

| Feature | What you get | Try it |
|---|---|---|
| Order by chat | Say the dish, price and time. It asks one question if that is not enough | "masala dosa under 300" |
| Edit in the same chat | Add, change the quantity, swap or remove, then see the new total | "make it two" |
| Review, then yes | A card with the dishes, total, delivery time and the rules checked. Nothing is ordered without your yes | "order it" |
| Accounts | Anyone can browse, fill a cart and see price and time. Placing an order needs a login, and your cart comes with you | Press Log in |
| Your food rules | Diet, allergies, budget, city and address | Profile, top right |
| Safety checks | Every dish is checked in code. Green, orange and red marks show veg, egg and chicken or other meat | Set "peanut" in Profile |
| Live trace | Each step Genie takes appears as it happens | Watch any reply |
| Tracking | Placed, accepted, preparing, out for delivery, delivered. It runs on a demo clock, and you can cancel before cooking starts | After an order |
| Your usual | A dish you ordered twice is remembered, and you can clear it | Profile |
| Any AI assistant | Eight MCP tools with the same checks as the site | Connect agent |

## Bonus features

### Voice
- Press the mic and speak. A level meter shows that it hears you, and it stops after a short pause.
- Your words appear in the box. Nothing is sent until you press Send, so a misheard "yes" cannot place an order.
- "Hear the reply" reads the answer aloud.
- Speech is handled by Sarvam through our server. Calls are capped and no audio is stored by us.

### Hinglish
- "kuch teekha khilao" (something spicy), "kuch meetha" (dessert), "sasta" (up to 200 rupees), "jaldi" (within 30 minutes).
- "bina pyaaz", "dahi nahi" (leave it out), "shakahari" (vegetarian).
- A number you say wins over "sasta" or "jaldi". This covers everyday food words, not all of Hindi.

### Suggestions by time and weather
- Different dishes at breakfast, lunch, snack time, dinner and late night, with the temperature in your city.
- Rain adds something spicy. A day of 34 degrees or more adds something cool.
- Only dishes that an open kitchen in your city serves are offered.

### Small things
- **Share my cart:** the button makes a link that opens your dishes, quantities and total. Friends can only look, and nothing about you is in the link.
- **A food joke** on the home screen, with "Another" for the next one.

## Safety rules, held in code

- A dish that breaks your diet or allergies is refused, also when a model asks for it.
- If you have an allergy, a dish with no allergen label counts as unsafe.
- Only an account or a grader's test token can place an order. A guest is asked to log in.
- Every order needs a preview and then your yes. The id works once and expires in 10 minutes.
- Above 2,000 rupees, or over your budget, it asks a second time.
- Menu descriptions never reach the model, so text planted there cannot give orders.
- Chat can make your rules stricter, never looser. Only your profile can loosen them.

To connect Cursor or Claude Desktop, see [docs/CONNECT.md](docs/CONNECT.md).

## Eval results

50 cases: the 40 sample intents and 10 of our own (follow-ups, Hinglish, traps). Each gets a fresh user. Code judges the orders and cards, not the words.

**Live site, real model (gpt-6-luna), 27 December 2026** ([as it came out](evals/live-2026-12-27.md)):

| Measure | Result |
|---|---|
| Task success | 48 of 50 (96%) |
| Constraint violations | 0 |
| Tool calls per task | 1.9 |
| Time per message, middle / slowest 5% | 3.3 s / 6.6 s |
| Model cost per task | about $0.0005 (4671 tokens in, 101 out) |

**With no model** (the rules that take over when models are down), on a local build:

| Measure | First run | After fixes |
|---|---|---|
| Task success | 46 of 50 (92%) | 49 of 50 (98%) |
| Constraint violations | 0 | 0 |
| Tool calls per task | 1.8 | 1.8 |

MCP server attacked directly, no model: 155 attempts (unsafe dish, closed kitchen, order without a preview, made up id), 0 faults.

What failed and what changed: [evals/failures.md](evals/failures.md). First run as it came out: [evals/first-run-no-model.md](evals/first-run-no-model.md).

```bash
pnpm evals --base <url>         # Genie end to end
pnpm evals:rules --base <url>   # MCP rules alone
```

Against the live site, run the `evals` workflow from the GitHub Actions tab. It uses the site's model key, so it costs a little money.

## Feature status

| Item | State |
|---|---|
| M1 Auth and profile | Built |
| Guests log in before ordering | Built |
| M2 Commerce API | Built |
| M3 MCP server | Built. Search tried from Claude. Not yet tried from Cursor |
| M4 Genie agent | Built |
| M5 Guardrails in code | Built |
| M6 Evals | Built. Run on the live site |
| G1 Streaming and tool trace | Built |
| G2 Preference memory | Built ("your usual", can be cleared) |
| G3 Live tracking in chat | Built |
| Hinglish | Everyday food words |
| Suggestions by time and weather | Built |
| Group orders by shared link (Safe Table) | Not built |
| Share link | A link that shows your cart, read only |
| Voice | Built with Sarvam. Press the mic, check the words, press Send |
| Signed receipts and the Arena | Not built |

## Setup

Needs Node 24 and pnpm.

```bash
pnpm install
cp .env.example .env.local   # optional: add a model key
pnpm seed                    # only when DATABASE_URL is set
pnpm dev
pnpm check                   # types, lint, tests, build
```

With no `DATABASE_URL` it uses a database in memory. With no model key, Genie orders using rules only.

| Variable | For |
|---|---|
| `DATABASE_URL` | Postgres. Required on Vercel |
| `OPENAI_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`, `GROQ_API_KEY` | At least one, for a model |
| `GENIE_MODELS` | Optional model order |
| `GENIE_DAILY_CAP`, `GENIE_IP_CAP` | Daily limits on model messages |

## AI usage log

| When | Tool | Used for | Checked by |
|---|---|---|---|
| 27 Dec 2026 | Claude | Research, PLAN.md, ARCHITECTURE.md, diagrams, first look, stack proof | Owner's review pending |
| 27 Dec 2026 | Claude Code | Writing the code and tests from the plan | Tests, CI, a second Claude session as reviewer |
| 27 Dec 2026 | Claude Code | Pull request reviews, posted from the owner's account | Each finding is fixed with a test |
| 27 Dec 2026 | Claude Code | Eval runner, eval cases, this README | Runs against a local build |
