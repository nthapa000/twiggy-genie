# What was tested before choosing the stack

27 December 2026, in Claude's workspace. Small throwaway code, not the app.

## 1. One `/mcp` route, old and new clients

Code: [proof/srv.mjs](proof/srv.mjs) and [proof/t.mjs](proof/t.mjs). Versions are in PLAN.md section 6, plus `@modelcontextprotocol/sdk` 1.32.3 as the old client.

| Check | Old client (2025-11-25) | New client (2026-07-28) |
|---|---|---|
| Tools listed, all with typed output | Pass | Pass |
| Allergen dish refused with a code | Pass | Pass |
| Made-up confirmation id | Refused | Refused |
| Cart changed after preview | Refused | Refused |
| Right id | Placed | Placed |
| Same id again | Refused | Refused |
| Another user's id | | Refused |

- No token gives 401.
- The AI SDK's MCP client, which Genie will use, listed the same tools.

## 2. The whole stack together

- Next.js 16.5.3, React 19.3.1, TypeScript 6.0.3 and the rest installed together. The production build passed.
- The built app answered `/mcp` with the right user, and gave 401 without a token.
- Argon2 password hashing worked inside the built app.
- One Vitest test passed on PGlite: ten calls for one confirmation id, one winner. PGlite runs one query at a time, so this proves the query, not real parallel use. That test runs on Neon in task B-03.

## 3. Not tested yet

- Nothing has run on Vercel, Neon or a real model.
- Claude Desktop and Cursor have not been tried. Task P-02 does that.
