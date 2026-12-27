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

## 27 December 2026: the shop and the MCP server

| Step | What was built |
|---|---|
| D-02 | 10 tables, seeded before each deploy. Tests use a real Postgres that lives in memory |
| A-01, A-02 | Accounts with argon2id, tokens stored only as a hash, the graders' test token |
| B-01 to B-04 | Safe search with honest messages, cart, preview, place, track, cancel, live updates |
| P-01 | `/mcp` with 8 typed tools. The same tests run with a 2025 client and a 2026 client |

- **Pull request 1 review** found real holes: "peanuts, milk" lost the peanut, and "haan do kar do" (make it two) counted as yes. 57 failing tests were written first, then the fixes.
- Checked by hand with the official MCP Inspector against the built server: 8 tools, safe results.

## First look, before the app

<img src="../design/genie-laptop.png" width="760"> <img src="../design/table-phone.png" width="190">

## 27 December 2026: Genie and the screens

| Step | What was built |
|---|---|
| N-01 to N-05 | The agent as an MCP client, asking or acting decided in code, the yes gate, model fallback and ordering with no model |
| Screens | Order box and live cart, order tracking, orders, profile with "your usual", sign up, log in, connect |

- Driven in Chrome at 1280 and 360 px from first search to a placed order. The first pictures showed the phone cart bar covering the yes button, which was then fixed.
- Not yet tried: a real model, the live site, voice.

## 27 December 2026: evals and README

| Step | What was built |
|---|---|
| E-01 to E-03 | Eval runner with 50 cases, an MCP rules attack check, a GitHub Actions button, and the README |

- With no model: 46 of 50 on the first run, 49 of 50 after two fixes. No unsafe dish or order in either.
- Not yet run: the same cases with real models on the live site.

## 27 December 2026: live eval run

- Real model on the live site: 48 of 50, no unsafe dish or order, middle reply time 3.3 s.
- Two faults in the eval runner fixed: the model cost was not priced, and a question card did not count as an answer.

## 27 December 2026: split replies on the screen

- With a real model, each piece of a reply showed on its own line. The pieces now join into one paragraph.
- The owner found it on the live site. Our browser checks had run with no model, which sends whole sentences.

## 27 December 2026: food only, and a smoother city list

- Genie answered maths and code questions. It is now told to decline them in one line and ask about food.
- The system city list is replaced by our own, with arrows, Enter, Escape and a press outside to close.

## 27 December 2026: a place asked for by name

- Live, "no i wanted frm jnct dosa" ended with Genie saying Dosa Junction 97 was not open. It was open.
- A guessed cuisine hid a named place. A named place now wins over the cuisine.
- "jnct", "jn" and "jct" are read as junction, and the number can be left out.
- A place that does not sell the dish is now called open, and alternatives name their restaurants.

## 27 December 2026: a named reason, and minutes that count down

- "Your saved food restriction" told nobody anything. A refusal now says the allergy list, the diet, or what was asked in chat.
- The order page showed the first estimate until delivery. It now counts down on the demo clock.

## 27 December 2026: leaving an order page crashed the app

- Opening an order and moving to another page showed "This page couldn't load".
- One effect returned what scrollIntoView gave back, a promise in new Chrome, and React tried to call it.

## 27 December 2026: suggestions that can be ordered together

- Dishes from three kitchens were offered while a cart can take only one, so most taps were refused.
- With a cart, only its kitchen is suggested. Without one, two places with a few dishes each.
- A refused dish is now replaced from the same kitchen when it has something safe.

## 27 December 2026: a rule said after the dish was added

- Kadai Paneer was added, "jain" was said later, and only "make it 2" revealed that it no longer fitted.
- The cart now marks such a dish with the reason as soon as the rule arrives. Ordering it was already refused.

## 27 December 2026: long dashes in replies

- The model joined sentences with a long dash. The reply is now cleaned in code, also when it arrives in pieces.

## 27 December 2026: how to connect an agent

- The navigation says "Connect agent" and has more room. The page lists the steps and things to say.
- The same guide is in docs/CONNECT.md.

## 27 December 2026: the green mark and meat allergies

- A veg Medu Vada asked for a second yes because no restaurant lists "chicken".
- A cart of only veg dishes now counts meat as checked. Other unlisted allergens still ask twice.
- Every dish was drawn with a green mark, chicken too. Dishes, cart and order card now show veg, egg or meat.
- The connect guide says why `/mcp` refuses a browser.

## 27 December 2026: suggestions by weather and time

- The home screen now offers dishes for the hour in India, and puts spicy food first in rain and dessert first in heat.
- With no weather it falls back to the hour alone.

## 27 December 2026: fuller connect steps

- Connect agent is now four steps, with a button that tests the token, a copy button and steps for five apps.
- The Claude Desktop block keeps the space out of the arguments, which Windows would split.

## 27 December 2026: voice

- A Speak button writes what you said into the box. Hear the reply reads the answer aloud.
- Both appear only when the server has a Sarvam key.

## 27 December 2026: a clearer mic

- The Speak button is now a mic icon. While recording, bars move with the voice and a timer counts to 30.
- The cart now says up front that one order comes from one restaurant.

## 27 December 2026: change a token's city, and find the log in

- Connect agent can move an existing token to another city, with no new setup in the app.
- The guest note on You now links to log in, not only to sign up.
- A new recording clears the old words from the box.
- The cart has a Share the link button. It is a link, not a shared cart.

## 27 December 2026: more from the bonus features

- Voice stops by itself after a pause.
- Hinglish reads meetha, sasta (up to 200 rupees), jaldi (30 minutes), shakahari and pyaaz.
- More suggestions for each meal time, and a food joke on the home screen.
- Log in is now a button in the header and on the You page.
- A guest can browse and fill a cart, and see the price and time, but must log in to place. The cart is kept.
- Profile moved to the right of the header.
- README explains every feature. ARCHITECTURE.md and DIFFERENT.md now say what is not built.
- The share button sends a link to the cart itself, read only, at /cart.
