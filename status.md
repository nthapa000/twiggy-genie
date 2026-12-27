# Status

Updated with every pull request. The task details are in `PLAN.md`, the reasons in `decision.md`.

## Now

| | |
|---|---|
| Gate | G1 to G3 merged and live. G5 evals and README in review. G4 is next |
| Live site | https://twiggy-genie-taupe-psi.vercel.app |
| Proven | One `/mcp` route works with old and new clients, and the full stack builds (`docs/research/proof.md`) |
| Dataset | Read and explained in `docs/research/dataset.md` |

## Waiting for the owner

- [ ] Exact closing time, and whether the walkthrough must finish today too
- [x] The dataset zip
- [x] A yes to create the public repo and to push there (27 December)
- [x] Vercel import, Neon database connected
- [x] Model key in Vercel
- [ ] Yes to run the evals on the live site with real models (costs money)
- [ ] Domain (PLAN.md section 4)

## Tasks

| Gate | Tasks | State |
|---|---|---|
| G0 Setup | S-01, D-01 | Done |
| | S-02 | Shell done. Waits for the Vercel import |
| | D-02 | Done in G2 |
| G1 Rules | C-01 to C-05 | Done and merged |
| G2 Commerce and MCP | A-01, A-02, B-01 to B-04, P-01 | Done, 279 tests in all |
| | P-02 | MCP Inspector passes on a local build. Cursor or Claude Desktop needs the live link and you |
| G3 Genie | N-01 to N-05 | Merged. Answers on the live site with a real model |
| G4 Safe Table and bonus | T-01 to T-05, X-01 to X-03 | Not started |
| G5 Evals and docs | E-01 to E-05 | Eval runner, cases and README done. Real model run and final diagrams left |
| G6 Submit | Z-01, Z-02 | Not started |
