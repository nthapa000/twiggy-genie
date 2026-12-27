# Style guide: simple pictures that explain one idea each

## Writing
- Write for someone new to the project: a first-year student, or you in six months.
- Box label = what the part **is** ("Hybrid search"). Sub text = what it **does** or the key fact ("keywords + meaning, cohort filter").
- Arrow label = what **moves** along it ("question + cohort", "top 30 passages"). Leave it off when it is obvious.
- Decision = a short question ("Seen before?", "Numbers match sources?"); label its outgoing arrows "yes" and "no".
- Put numbers people remember in sub text or arrow labels: "30 to 6", "every 15 min", "under 1 minute".
- Jargon: the first time a picture uses a term (RRF, HNSW, JWT, SSE), the README glossary explains it in one line.

## Layout recipes
- **Flow:** left to right in a row. A long flow wraps to the next row and runs right to left (snake), so arrows stay short.
- **People** on the far left (col 0). **Stores** on the right or along the bottom row. **Outside services** at the edges.
- **Groups** for "what belongs together": a module, a loop, a deploy target. Keep each group's members in one block of cells with no other boxes inside.
- **Notes** (kind `note`, `w: 2`) in an empty corner, for one remark the picture cannot show.
- **Grid:** each cell is 320 by 170 pixels. 4 to 6 columns and 2 to 4 rows fit a laptop screen. Leave a column or row empty rather than squeezing.
- **Arrows:** same row joins side to side; different rows join bottom to top through the gap between rows. If an arrow must cross the picture, move a box first; use `sides` only when moving does not work. Arrows that would cross each other usually mean the boxes are in the wrong order.
- **Dashed arrows** for background or later flows; **dashed borders** (`planned`) for parts not built yet.
- **Colour means kind**, not decoration. Use group colours to separate loops: blue for answering, orange for ingestion, green for stores or evaluation, violet for AI, gray for platform.

## Visual checklist (step 8: check every JPG)
1. Every word is inside its box; nothing is cut or touching a border.
2. No arrow runs through a box, a label, or a group title it does not belong to.
3. Arrow labels sit on their own arrow and do not cover an arrowhead.
4. The picture reads in one direction; a reader can follow the main path without searching.
5. Nothing is cramped; the picture is not mostly empty either (remove empty rows and columns).
6. The title says what the picture shows, and the picture shows only that.
7. The key at the bottom matches what is drawn.

## Suggested sets
Always check `ARCHITECTURE.md` and `PLAN.md` first; drop pictures for parts that do not exist and add pictures for new parts.

**Full project (8 to 12 pictures):**
| File | Shows | Sources |
|---|---|---|
| `01-big-picture` | who uses it, the three pieces, one set of rules, the database | PLAN 7 |
| `02-deployment` | what runs where: GitHub, Vercel, Neon, model APIs, domain | PLAN 4, 6 |
| `03-one-order` | one order from a sentence to the door | PLAN 8, 9, 10 |
| `04-confirmation` | what `place_order` checks inside one transaction | PLAN 9.3 |
| `05-guard` | may this person have this dish | PLAN 9.1 |
| `06-ask-or-act` | when Genie asks, acts or waits for yes | PLAN 10.2, 10.3 |
| `07-hidden-instructions` | five layers against menu text attacks | PLAN 11 |
| `08-safe-table` | the X factor: join, match, plates, yes, receipt | PLAN 5 |
| `09-data-model` | tables and how they connect | ARCHITECTURE |
| `10-evals` | cases, database check, report, fix loop | PLAN 13 |

**A portion (4 to 6):** a big picture of the portion, then one picture per stage or decision.

**One component (2 to 3):** where it sits (its neighbours only), then inside it (steps and decisions), then optionally its data.
