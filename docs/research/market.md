# Market and UI research

Done on 27 December 2026. Each line says what the source says, then what we took from it. "Not found" means we did not find it in the pages listed, not that it does not exist.

## Ordering food through an AI, today

| Who | What we read | What we took |
|---|---|---|
| Swiggy MCP | [Food reference](https://mcp.swiggy.com/builders/docs/reference/food/): 20 tools for discovery, cart, coupons, UPI, ordering, tracking. Sign-in is OAuth 2.1 with PKCE over streamable HTTP ([docs](https://mcp.swiggy.com/builders/docs/)). Not found: allergen or diet input, cancel tool, a stated server-side confirmation id. The descriptions are shortened | Cancel, safety and proof are open ground |
| Swiggy launch | [Press release](https://www.swiggy.com/corporate/press-release/swiggy-now-lets-you-order-food-dineout-and-shop-on-instamart-directly-inside-chatgpt-and-claude/), January 2026: Food, Dineout and Instamart inside ChatGPT, Claude and Gemini | The brief copies a real market move |
| Zomato MCP | [Setup guide, checked November 2026](https://agnost.ai/blog/zomato-mcp-server-order-food-claude-desktop): search, menu, cart, QR payment, tracking. The assistant asks before checkout, no server gate is documented. Vague place names often fail | Server-side gate. City names must be forgiving |
| Group orders in India | [YourStory](https://yourstory.com/2024/08/zomato-swiggy-unveil-group-ordering-feature), [NewsBytes](https://www.newsbytesapp.com/news/science/how-swiggy-s-group-ordering-feature-works/story), August 2024: a link or QR, up to 40 people, one cart, one payer | Link and QR are familiar. Personal rules are missing |
| Ask DoorDash, US | [Quartz](https://qz.com/doordash-ask-ai-chatbot-ordering-reservations-061126), June 2026: text, photo and voice. DoorDash says grocery carts are finished five times faster. [Unite.AI](https://www.unite.ai/?p=476634), September 2026: orders by text, remembers the usual, handles mixed diets in a group | The closest rival to the Safe Table. We differ by checking in code and showing proof |
| Meituan Xiaomei, China | [Pandaily](https://pandaily.com/meituan-xiaomei-personal-agent-app-ai-wallet-budgeted-ordering), 21 December 2026: an AI Wallet with a budget, and a check above it | The second yes |
| Alibaba Qwen, China | [Alibaba](https://home.alibabagroup.com/document-1948497434959151104), January 2026: ordered 40 cups of bubble tea in a live demo, payment inside the chat | Speed is taken. Trust is not |

## Why proof matters

- **India, 2025:** a Bengaluru consumer commission held Swiggy and a restaurant jointly liable after prawns were found in a vegan sandwich, and rejected the "only an intermediary" defence. [The Logical Indian](https://thelogicalindian.com/?p=87596)
- **UK food regulator:** about 5% of people report a food hypersensitivity, and customers with allergies may be reluctant to ask about allergens. [FSA](https://www.food.gov.uk/research/food-hypersensitivity/does-proactively-asking-about-allergens-before-ordering-by-food-business-operator-staff-improve-customer-outcomes?print=1)
- **Payments already solved the "did they really agree?" problem.** An approval is linked to the exact amount and payee. [AP2 glossary](https://ap2-protocol.org/glossary/), [AP2 specification](https://ap2-protocol.org/ap2/specification/)

## What draws people in

| Finding | Source |
|---|---|
| US shoppers prefer an AI helper for comparing features (63%) and stock checks (59%). When something breaks they want a person | [Retail Insider on Baymard's survey of 2,273 shoppers, November 2026](https://retail-insider.com/retail-insider/2026/11/shoppers-want-ai-to-help-them-shop-not-to-fix-their-problems-or-fake-their-photos-baymard/) |
| Only 16% are comfortable letting an assistant shop for them. 75% are very cautious with personal data | [Coveo, 4,000 shoppers in the US and UK, 2026](https://www.coveo.com/en/resources/reports/2026-commerce-relevance-report) |
| Trust breaks on missing links, prices that do not match, and old availability | [Search Engine Journal](https://searchenginejournal.com/trust-in-ai-shopping-is-limited-as-shoppers-verify-on-websites) |
| Trust is strongest when AI compares and shows trade-offs, and drops near the purchase | [Retail Gazette on McKinsey](https://www.retailgazette.co.uk/?p=200797) |

**What we did with it:** compare first, show the checks, never let the model write a price, and leave the last tap to the person.

## Technical facts that shaped the plan

| Fact | Source |
|---|---|
| MCP 2026-07-28 removed the opening handshake and sessions | [Changelog](https://modelcontextprotocol.io/specification/2026-07-28/changelog.md) |
| Interactive cards inside Claude and ChatGPT (MCP Apps) are an official extension since January 2026 | [MCP blog](https://blog.modelcontextprotocol.io/posts/2026-01-26-mcp-apps/) |
| Free Gemini tier: 20 requests a day for 3.8 Flash, 500 for Flash-Lite. A third-party guide, so check AI Studio | [ScriptByAI](https://www.scriptbyai.com/gemini-api-free-tier-limits/) |
| Groq free plan for gpt-oss-120b: 8,000 tokens a minute, 200,000 a day. Sources disagree on requests a day (100 or 1,000) | [BenchLM](https://benchlm.ai/free-tier/groq), [Truto](https://truto.one/tools/api-rate-limits/groq/) |
| Vercel functions on the free plan can run 300 seconds | [Vercel limits](https://vercel.com/docs/functions/limitations) |

## Not checked

- We did not install the rival apps, so nothing here comes from using them.
- Nobody outside the team has tried our design yet.
