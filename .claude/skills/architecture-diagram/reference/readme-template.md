# README template for a diagram folder

Copy the block below into `docs/diagrams/<slug>/README.md` and fill it in. Keep it short: the pictures carry the detail, the text says what to notice.
Links from this folder to the docs start with `../../../` (for example `../../../PLAN.md#9-the-rules-in-core-one-by-one`).

```markdown
# <Scope title>: architecture in pictures

> <One sentence: what this part of Twiggy Genie does and why it matters.>
> Made with `/architecture-diagram` on <YYYY-MM-DD> from <docs and code read>. Status: <design, not built yet | partly built | built>.

## In one minute
- <3 to 5 bullets: the whole story in plain words, no jargon>

## How to read the pictures
- Read left to right, top to bottom. Arrows show what moves where; the words on an arrow say what moves.
- Colour shows the kind of part; each picture has a key at the bottom.
- A dashed border means planned, not built yet. A dashed arrow means it happens in the background or later.

## 1. <Picture title>
![<Alt text: what the picture shows, in one sentence>](01-<name>.jpg)

- <3 to 6 bullets: what to notice, in reading order. Name boxes exactly as drawn.>
- <One bullet with the key number or rule, e.g. "Only the best 6 passages reach the model.">
- More: [<PLAN section name>](../../../PLAN.md#<anchor>)

## 2. <Picture title>
...

## Built vs planned
| Part | Status | Task |
|---|---|---|
| <part> | <built / planned> | <task id from PLAN.md> |

## Words used
| Word | Meaning |
|---|---|
| <term in the pictures> | <one plain line> |

## Edit these diagrams
- Source: `diagrams.json` in this folder. Change it, then re-render from the repo root:
  `node .claude/skills/architecture-diagram/scripts/render.mjs docs/diagrams/<slug>/diagrams.json`
- Or run `/architecture-diagram <scope>` again to update the set and this README.
- To tweak a picture by hand, open the `.excalidraw` file at https://excalidraw.com (menu, Open). Hand edits are lost on the next re-render, so copy lasting changes back into `diagrams.json`.
```

## Index row
Add or update one row in `docs/diagrams/README.md`:
```markdown
| [<slug>](<slug>/README.md) | <what it shows, one line> | <number of pictures> | <YYYY-MM-DD> |
```
