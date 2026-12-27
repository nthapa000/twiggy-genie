# What failed, and what changed

All runs on 27 December 2026. Unless a section says otherwise, with no model, against a local build.

## Faults in the app, found by the evals

| Cases | What happened | Change | Test |
|---|---|---|---|
| t3 | "order 12 dal makhani" put 1 in the cart. The number was ignored | The number after "order" or "get me" is now the quantity | `tests/genie/evalfix.test.ts` |
| h3 | "bhook lagi hai" searched the menus instead of asking | "bhook" now counts as hunger with no food named, like "bhookh" | `tests/core/decide.test.ts` |

## Faults in our own tests

| Case | What happened | Change |
|---|---|---|
| m2 | "I want a paneer dish" already added one, so adding again and doubling gave 4. The app was right | The first message is now "show me paneer dishes" |
| m3 | Said "one more" with an empty cart | It now picks a dish first |
| m cases | The runner added the first dish again when the cart already had one | It now only asks to see the order |

Fixes to the runner and to case m3 were made before the first saved run. Case m2 was changed after it.

## Live run with a real model

48 of 50. Case 5 also failed. No Pune dish has biryani in its name, so we infer the same cause as with no model. The run kept no replies.

| Case | What happened | First wrong step | Change |
|---|---|---|---|
| 6 | "order from Spice House 7, whatever they recommend" was marked "no answer" | Two possible causes: our judge did not count a question card as an answer, or the model used a tool and then said nothing. The run kept no replies, so neither is proven. Sent again by hand, Genie said the place is not open, offered three dishes and asked which | A question card now counts, streamed words are read as one sentence, and Genie always says something after using tools. The live score stays 48 of 50 |

## Still failing

| Case | Why |
|---|---|
| 5 | "10 paneer biryanis" in Pune. No Pune menu has biryani, so there is no 2,000 rupee order to confirm. Genie says it is not on any menu and offers the nearest dishes |
