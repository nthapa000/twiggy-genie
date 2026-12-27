---
name: architecture-diagram
description: Draw hand-drawn Excalidraw-style architecture diagrams (JPG images plus editable .excalidraw files) of the whole project, a portion of it, or one component, and write a plain-English README.md that explains them, in a new folder under docs/diagrams/. Use when the user asks for an architecture diagram, a system picture, a visual explanation of how a part of Twiggy Genie works, or /architecture-diagram.
argument-hint: "<what to draw, e.g. 'the full project' or 'the confirmation flow'>"
---

# /architecture-diagram

Turn "what to draw" into a small set of simple, hand-drawn pictures and one short explainer.
Output folder: `docs/diagrams/<slug>/` with `NN-name.jpg`, `NN-name.excalidraw`, `diagrams.json` (the source) and `README.md`.

The user asked for: **$ARGUMENTS**
If that is empty, draw the full project and say so in the report.

## Rules
- **Plain English.** Words a first-year student understands. Box labels 6 words or fewer; detail goes in `sub` (14 words or fewer); arrow labels 6 words or fewer; a decision is a short question.
- **One idea per picture**, 6 to 10 boxes (14 at most). When a picture gets busy, split it.
- **True to the docs.** Use the names in `ARCHITECTURE.md` and `PLAN.md` (file names like `core/guard.ts` go in `sub`). Never invent a part that the docs or code do not have.
- **Built vs planned.** Check the code. If a picture mixes built and not-yet-built parts, mark the unbuilt ones `"planned": true` (dashed border). If nothing in it is built yet, do not dash everything: say "design, not built yet" in the subtitle and the README status table.
- **Safe.** No secrets, env values, keys, emails or other personal data in any picture or text.
- **Write only** inside `docs/diagrams/`. Do not edit the renderer in `.claude/` during a normal run; if it has a bug, report it. Commit only as part of the task you are on (CLAUDE.md).

## Steps
1. **Scope.** Decide the kind of request and the size of the set:
   | Request | Pictures |
   |---|---|
   | full project | 8 to 12 |
   | a portion (a loop, a phase, several components) | 4 to 6 |
   | one component or flow | 2 to 3 |
   The first picture is always the big picture of the scope; the rest zoom in, in reading order.
2. **Gather facts.** Read `ARCHITECTURE.md`, the PLAN sections for the scope, `status.md`, and the code under `core/`, `svc/`, `mcp/`, `genie/`, `db/` and `app/` if it exists. Note what is built and what is planned (task ids from `PLAN.md`).
3. **Plan the set.** Write the list of pictures (file name, title, the one idea it shows). For the full project, start from the suggested set in [reference/style-guide.md](reference/style-guide.md).
4. **Folder.** `docs/diagrams/<slug>/`, slug in lowercase kebab case (`full-project`, `ingestion`, `retrieval`). If the folder exists, read its `diagrams.json` and `README.md` first and update them in place; keep file numbers stable.
5. **Write `diagrams.json`** in that folder. The format is in [reference/spec-format.md](reference/spec-format.md); a worked example is [reference/example-diagrams.json](reference/example-diagrams.json). Layout recipes are in the style guide.
6. **Render.** Install once, then render (both from the repo root):
   ```bash
   npm ci --prefix .claude/skills/architecture-diagram/scripts      # only if scripts/node_modules is missing
   node .claude/skills/architecture-diagram/scripts/render.mjs docs/diagrams/<slug>/diagrams.json
   ```
   Add `--only NN-name` to render one picture, `--check` to lint without writing.
7. **Fix every error and warning** the renderer prints: move boxes (row, col), shorten labels, set `sides` on an arrow, or split the picture. Errors stop a picture from being written.
8. **Look at every JPG** with the Read tool and check it against the visual checklist in the style guide (text inside boxes, no arrow through a box or a label, the flow reads left to right and top to bottom, nothing cramped, the story matches the title). Fix and re-render, at most 3 rounds per picture; then list what is still not right in the report.
9. **Write `README.md`** in the folder from [reference/readme-template.md](reference/readme-template.md): a section per picture with the image embedded (`![alt text](NN-name.jpg)`) and 3 to 6 plain bullets, links to the PLAN sections, a built vs planned table, and a short glossary.
10. **Update the index** `docs/diagrams/README.md` (one row per folder).
11. **Report** in 8 lines or fewer: the folder, the pictures (one line each), warnings left, assumptions. Suggest a commit message such as `docs(diagrams): add <slug> architecture diagrams`, but do not run it.
