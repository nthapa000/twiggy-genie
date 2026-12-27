# Decisions, prompts and discussion

Everything decided for this project, newest at the bottom of each list. Add to it, never rewrite it. A changed decision gets a new row that names the old one.

## 1. What the owner asked for

Prompts are copied as written.

**P1, 27 December 2026**

> here is the full detail target even bonus also and we will deploy in it in vercel and ill we using my domain
>
> * take reference of Learning Japanese N5 web app for the detail like how we are working, what are my requirement from claude, .claude folder , claude.md etc etc
>
> First i want you to make indepth plan of how are we executing and everything and our plan.md in depth
>
> * i want the UI of platform sleek and modern AND dont use claude inbuild ui , search for UI / UX of competitors and everything , see research what parts attract users etc
> * Remeber we need to target all and every evaluation check.ist
>
> Also from my iitj-bot repo in github you can find ./architecture-diagram command also have it in repo
>
> * and after whole planning of the project , then feed that plan and make architecture diagrams and architecture.md file with all data model tradeoff and diagram (excalidraw time -> mentioned in that command file)
>
> Also have a X factor in our application standout from the crowd, build something X factor while also ensuring to satisfying all evaluation checklist
>
> * do market analysis and figure out what could be that X factor, search cross market application etc all over the globe and yes do your best
>
> * Also create a .md showing how we are different from the others , explaining .claude and diff design aspect, or decision we took, feature we implement , research we did etc etc

**P2, 27 December 2026**

> No need to consider for time --> we will focus on shipping past and implementing as many features as possible --> we are doing test based approach --> and you push each and every commit by by github only and also PR review each by my username only and also fix them
>
> so lets start the coding part have all these files in the github repo

## 2. Decisions

| No. | Decision | Why | From |
|---|---|---|---|
| 1 | Target every checklist row and all four bonus items | Asked for | P1 |
| 2 | Work like the N5 app: plan.md, decision.md, status.md, progress page, tests first, fresh reviews | Asked for | P1 |
| 3 | One pull request per gate, not per task | One day. The N5 app had weeks | Plan |
| 4 | X factor is the Safe Table with a signed receipt, plus the Arena | Section 4 | Plan |
| 5 | One Next.js app holds the API, the MCP server and Genie | One set of rules, one deploy | Plan |
| 6 | The 8 tool names stay exact. Extra needs become optional inputs | The hidden tests use the names | Brief |
| 7 | The dataset wins over this plan wherever they disagree | We wrote the plan before seeing it | Plan |
| 8 | AI credit lines stay out of commits. AI use is told in the README | The owner's rule and the contest's rule | N5, brief |
| 9 | No name, colour or layout that copies Swiggy or Zomato | Twiggy is a made-up brand, and it must stand on its own | Plan |
| 10 | No time cuts. As many features as possible, tests first | Asked for. Replaces the clock in the first plan | P2 |
| 11 | Every commit is pushed under the owner's name. Pull requests and reviews are posted from the owner's GitHub page | Asked for. The README's AI usage log says openly that Claude wrote the code and the reviews | P2 |

## 3. Discussion worth keeping

- **The hidden tests use somebody else's agent.** That is why the errors carry a "next" line, and why the MCP part must be perfect before Genie starts.
- **Half the score is a conversation about the code.** That is why small beats clever.
- **The domain was once blocked on the campus network** as newly registered. The `vercel.app` link stays in the README as a spare.

## 4. How the choices were made

### X factor

- **Weighed:** Safe Table, Arena, cart card inside Claude, automatic ordering with no yes, calorie coach, price comparison across apps.
- **Picked:** Safe Table, with the Arena as support.
- **Why:** it earns bonus points (group orders), and it shows off the guard, which already earns points. It fits India, where one table often has a Jain, a vegetarian and a non-vegetarian.
- **Costs:** four extra tasks. If the clock slips, the receipt's public page is cut before the table.

### Match score

- **Weighed:** average of all guests, votes, lowest guest only, a mix.
- **Picked:** 0.7 lowest and 0.3 average.
- **Why:** an average lets one person suffer. Lowest only ignores everyone else when two places tie.
- **Costs:** the numbers are our judgement, not measured. They sit in one constant.

### Confirmation id: row in the database or signed token

- **Weighed:** a signed token that carries the cart, or a random id with a saved fingerprint.
- **Picked:** random id.
- **Why:** single use needs memory anyway, and a signed token cannot be cancelled when the cart changes.
- **Costs:** one more table.

### Second yes

- **Weighed:** an extra input such as `confirm_high_value`, or a second id.
- **Picked:** a second id.
- **Why:** a stranger's model would just set the extra input to true on the first call. A second id forces a real second step, and the tool signature stays as the brief wrote it.
- **Costs:** one more state to test.

### Over the default budget

- **Weighed:** refuse, warn, ask again.
- **Picked:** ask again, the same way as ₹2,000.
- **Why:** a budget is a wish, an allergy is not. **Open:** the 40 sample intents may show a different expectation. D-01 checks.

### Unknown allergen data

- **Weighed:** allow with a note, or hide.
- **Picked:** hide from people with an allergy, and say how many were hidden and why.
- **Costs:** fewer choices for them.

### Order stages

- **Weighed:** a cron job, a queue, the browser asking to move on, or the clock.
- **Picked:** the clock.
- **Why:** there is nothing to break. Early stages last 90 seconds so that a tester can still cancel.

### Look

- **Weighed:** a chat app skin, a food app copy with photos, or a design built on the veg mark.
- **Picked:** the veg mark.
- **Why:** it is Indian, it already means "checked", and no rival uses it as its main sign, as far as we saw.
- **Costs:** no photos, so the type and spacing must carry it.

### Travel speed

- **Weighed:** 20, 25 or 30 km per hour, with 1.3 for road over straight line.
- **Picked:** 25.
- **Why:** the data gives no formula. At 25 the brief's own sentence ("30 minutes, under 300, no peanuts") has several answers in Bengaluru.
- **Costs:** it is a guess. It sits in one constant in `core/eta.ts`.

### Open or closed

- **Weighed:** the `is_open` flag, the hours, or both.
- **Picked:** the flag. Hours are shown as text.
- **Why:** the dataset README makes the flag the rule. Using hours too would refuse 12 evening kitchens that the data calls open.

### A wish no kitchen can meet

- **Weighed:** return nothing, or return the nearest dishes as if they matched.
- **Picked:** return the nearest, marked `loose`, plus the cuisines that are open in the city.
- **Why:** half the cities have no biryani. The person must hear that first, then get a real choice.

### Cart rules said in chat

- **Weighed:** apply a rule such as "no peanuts" to one call, or keep it with the cart.
- **Picked:** keep it with the cart until the order is placed.
- **Why:** the next dish must follow it too, also when another assistant forgets to send it again.

### Forgiving names in /mcp

- **Weighed:** refuse `dishId` and `qty`, or accept them.
- **Picked:** accept. The published schema stays exact, only the check before it is forgiving.
- **Why:** a stranger's model writes the calls. A refusal over a name helps nobody.

### Where tables are updated

- **Weighed:** by hand, in CI, or before each Vercel build.
- **Picked:** before each build (`vercel-build`). Migrations only add things.
- **Why:** Claude's workspace cannot reach the database, and nobody can forget the step.

### Buttons on the screen

- **Weighed:** turn a tap into a sentence for the model, or call the tool straight.
- **Picked:** call the tool straight, through the same gate as speech.
- **Why:** a tap is exact, costs nothing and works when no model does. Rules said in the chat still apply.

### The first screen

- **Weighed:** a landing page with a button, or the order box itself.
- **Picked:** the order box. `/genie` sends you to it.
- **Why:** a visitor can order with no account and no tour.

### Where the server runs

- **Weighed:** Vercel's default in the US, or Singapore beside the database.
- **Picked:** Singapore, set in `vercel.json`.
- **Why:** every tool call reads the database a few times. From the US each read crossed the world, and one reply took 19 seconds.

### How the evals judge

- **Weighed:** have a model grade the replies, or check the orders and cards with code.
- **Picked:** code. The runner answers as a person would: picks the first dish, says yes to the card.
- **Why:** it costs nothing extra, gives the same verdict every time, and cannot be talked round.

### What a reply counts as in the evals

- **Weighed:** only words and dishes, or a question card too.
- **Picked:** a question card too, and streamed words joined before looking for a question.
- **Why:** both are what the person sees. **Cost:** later runs are not judged quite like the first live one.

### Where reply pieces are joined

- **Weighed:** hold the words on the server until the reply ends, or join them on the screen.
- **Picked:** on the screen (`ui/join.ts`).
- **Why:** the words still appear as they are written. **Cost:** other readers of `/api/genie` join them too, as the eval runner does.

### Questions that are not about food

- **Weighed:** answer them, block them with word lists, or tell the model to decline.
- **Picked:** tell the model.
- **Why:** word lists would block real orders. **Cost:** a model can still slip, and nothing unsafe depends on this rule.

### A named place and a cuisine that disagree

- **Weighed:** tell the model not to guess cuisines, or let the name win in code.
- **Picked:** both, with the code as the one that counts.
- **Why:** the model guessed "South Indian" from "Dosa Junction", a North Indian kitchen. **Cost:** a cuisine sent with a place name is ignored.

### Minutes left on an order

- **Weighed:** keep the first estimate, count real minutes, or count down at the demo clock's speed.
- **Picked:** the demo clock's speed.
- **Why:** the order arrives in 210 seconds, so real minutes would still read 30 at delivery. **Cost:** a minute on screen passes in about six seconds.

### Suggestions and the one kitchen rule

- **Weighed:** allow several kitchens in one order, label other places, or suggest from one kitchen.
- **Picked:** suggest from the cart's kitchen, in the server so other assistants get it too.
- **Why:** one order, one delivery. **Cost:** less variety once something is in the cart.

## Food marks on dishes

- Options: green for every dish (the bug), or one mark for each dish type.
- Pick: green dot for veg, red triangle for meat, orange dot for egg.
- Reason: the data already says which is which, and the screen showed chicken as veg.
- Cost: one more colour. It appears only on food marks.

### Weather for suggestions

- **Weighed:** a paid weather service, Open-Meteo, or the hour alone.
- **Picked:** Open-Meteo, asked by the server with a 1.5 second limit, kept 15 minutes per city.
- **Why:** no key and no location from the person. **Cost:** weather is for the city, and nothing shows when the service is slow.

## Voice

- Options: the browser's own speech feature, or Sarvam through our server.
- Pick: Sarvam. The words fill the text box and the person presses Send.
- Reason: better with Indian speech and Hinglish, and a misheard "yes" cannot place an order.
- Cost: audio goes to Sarvam and each clip costs money, so calls are capped. Nothing is stored here.

## Only an account can order

- Options: let guests order; ask for login before anything; let guests browse and ask at ordering.
- Pick: guests browse and fill a cart, and log in to preview or place.
- Reason: an order belongs to a person, and trying the app stays easy.
- Cost: one more step before the first order. The graders' eval token is not a guest, so their tests are unchanged.
