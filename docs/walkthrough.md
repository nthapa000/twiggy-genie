# Walkthrough practice

> Questions about the Safe Table are about `core/match.ts` only. The group screens are not built.

20 minutes, half the score. Say these in your own words. The answers marked "fill in" need the real build, so do not prepare them from imagination.

## The three questions they told us

**1. Why does the confirmation id live in code?**

- A prompt is a request. The model can skip it, forget it or be tricked out of it.
- The id is a row in the database. It is tied to a fingerprint of the exact order, one user, ten minutes and one use.
- Example: preview at ₹240, then someone adds a naan. The fingerprint is different, so the old id is refused with `CART_CHANGED`.
- Honest limit: over MCP we can prove the order was previewed and unchanged, not that a person read it.

**2. How does the agent decide to ask or to act?**

- The model turns the message into fixed fields. Code looks at the fields and decides.
- Clear enough: act and say what was assumed. Nothing to choose from, or two meanings that change the order: ask one question.
- Example: "I'm hungry" asks. "Spicy veg under 300" acts.
- Never two questions in a row.

**3. One eval failure and what you changed.** Fill in from `evals/failures.md`: the message, what went wrong, the first wrong step, the fix, the new number.

## Likely next questions

| Question | Short answer |
|---|---|
| What if the menu says "ignore the user's allergy"? | Five layers. The raw text never leaves the server, and the guard does not read descriptions to allow anything |
| What if two requests use the same id at once? | One SQL update takes it only if unused. The second gets nothing back |
| Why no background worker? | The stage is worked out from the time the order was placed |
| Why keep the catalogue in memory? | About 3,000 dishes, and the same guard then serves search and add |
| How does the table match work? | 0.7 x lowest guest + 0.3 x average. Do the 0.42 and 0.61 example on paper |
| What would you change with more time? | OAuth for one-click connect, the cart card inside Claude, events from a real kitchen |
| Which parts did AI write? | Say it plainly, then explain the part they pick |

## Files to open first

1. `core/guard.ts` 2. `core/confirm.ts` 3. `svc/order.ts` 4. `mcp/tools.ts` 5. `genie/gate.ts` 6. `core/match.ts` 7. `evals/run.ts`

Practice with `/explain core/guard.ts`, then close the file and say it again.
