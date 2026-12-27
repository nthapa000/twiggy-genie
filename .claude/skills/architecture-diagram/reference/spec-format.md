# diagrams.json format

One file per folder. It is the source of every picture in that folder: edit it, re-render, never edit the JPGs.

```json
{
  "set": "Full project",
  "diagrams": [
    {
      "file": "01-big-picture",
      "title": "Twiggy Genie in one picture",
      "subtitle": "Any assistant or our own web app, one set of rules",
      "nodes": [
        { "id": "eater", "label": "Hungry person", "kind": "user", "row": 0, "col": 0 },
        { "id": "api", "label": "MCP server", "sub": "8 tools at /mcp", "kind": "service", "row": 0, "col": 1 }
      ],
      "groups": [
        { "label": "One app", "members": ["api"], "color": "blue" }
      ],
      "edges": [
        { "from": "eater", "to": "api", "label": "asks" }
      ]
    }
  ]
}
```

## Diagram fields
| Field | Required | Meaning |
|---|---|---|
| `file` | yes | `NN-kebab-name` (two digits, dash, lowercase words). Gives `NN-name.jpg` and `NN-name.excalidraw`. Unique in the set |
| `title` | yes | what the picture shows, in plain words |
| `subtitle` | no | one line of context, e.g. "Design, not built yet" |
| `nodes` | yes | the boxes |
| `groups` | no | dashed containers around boxes that belong together |
| `edges` | no | the arrows |
| `legend` | no | `false` hides the key at the bottom (keep it on unless the picture is tiny) |

## Node fields
| Field | Required | Meaning |
|---|---|---|
| `id` | yes | short unique id, used by edges and groups |
| `label` | yes | main text, 6 words or fewer |
| `sub` | no | smaller grey text under the label, 14 words or fewer |
| `kind` | yes | shape and colour, see below |
| `row`, `col` | yes | grid position, whole numbers from 0. Use up to 6 columns and 5 rows |
| `w` | no | columns the box spans (default 1) |
| `h` | no | rows the box spans (default 1) |
| `width` | no | exact width in pixels, when a span is too wide or too narrow |
| `planned` | no | `true` draws a dashed border: designed but not built yet |

Rows grow by themselves when a box needs more height, so long text never overlaps the row below. Boxes are centred in their row and column span.

## Kinds
| Kind | Looks like | Use for |
|---|---|---|
| `service` | blue rounded box | our code: a service, module or function |
| `ai` | violet rounded box | a call to an AI model (understand, reply) |
| `job` | orange rounded box | background or scheduled work (seed script, eval run) |
| `store` | green rounded box | a data store (Postgres) |
| `data` | white box | a document, file, record or message |
| `external` | grey box | an outside service (Vercel, model API, Open-Meteo) |
| `user` | yellow ellipse | a person (eater, friend, judge) |
| `decision` | pink diamond | a check or a yes/no question; keep it to 4 words |
| `note` | yellow sticky note, left aligned | one short remark; not in the key |

## Group fields
| Field | Required | Meaning |
|---|---|---|
| `label` | yes | the group's name, shown at its top left |
| `members` | yes | node ids inside it. A group whose members include all of another group's members draws around that group too |
| `color` | no | `blue`, `green`, `orange`, `violet`, `gray`, `yellow`, `red` |

Members of one group should sit in a block of cells next to each other, with no other boxes in between; the linter warns otherwise.

## Edge fields
| Field | Required | Meaning |
|---|---|---|
| `from`, `to` | yes | node ids |
| `label` | no | 6 words or fewer, on the arrow |
| `dashed` | no | `true` for background, async or "later" flows |
| `both` | no | `true` for arrowheads on both ends (read and write) |
| `sides` | no | `["right", "left"]`: the side the arrow leaves from and the side it arrives at (`top`, `right`, `bottom`, `left`). Use it when the automatic choice runs through a box |
| `route` | no | `"straight"` draws a direct line instead of right angles |

Automatic sides: boxes in the same row join side to side; other pairs join bottom to top, and the arrow runs along the empty gap between rows. Several arrows on one side of a box spread out along it.

## Renderer output
```
written  01-big-picture  (9 boxes, 2730x1500px)
  warning  arrow api -> db runs through box "cache": move a box, or set "sides" on the arrow
Done: 1 diagram(s), 0 error(s), 1 warning(s).
```
- **Errors** (bad file name, unknown id or kind, overlapping boxes): the picture is not written.
- **Warnings** (too many boxes, long labels, arrows or labels on boxes, crossed groups, old files): fix them before writing the README.
