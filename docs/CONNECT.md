# Connect your agent

Order food on Twiggy Genie from your own AI app, over MCP. The same steps are on the site under **Connect agent**.

- Page: https://twiggy-genie-taupe-psi.vercel.app/connect
- MCP address: `https://twiggy-genie-taupe-psi.vercel.app/mcp` (Streamable HTTP)

## 1. Get a token

Use the form on the page, or run:

```bash
curl -X POST https://twiggy-genie-taupe-psi.vercel.app/api/eval/token \
  -H "Content-Type: application/json" \
  -d '{"diet":"veg","allergens":["dairy"],"city":"Bengaluru","budget":500}'
```

The reply is `{"token": "..."}`. It works for 7 days and is a fresh person with an empty cart.

## 2. Add it to your app

Replace `YOUR_TOKEN`, save the file and restart the app.

**Cursor**, in `.cursor/mcp.json` or Settings, MCP:

```json
{
  "mcpServers": {
    "genie": {
      "url": "https://twiggy-genie-taupe-psi.vercel.app/mcp",
      "headers": { "Authorization": "Bearer YOUR_TOKEN" }
    }
  }
}
```

**Claude Desktop**, in `claude_desktop_config.json` (Settings, Developer, Edit Config). It needs Node:

```json
{
  "mcpServers": {
    "genie": {
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote",
        "https://twiggy-genie-taupe-psi.vercel.app/mcp",
        "--header",
        "Authorization: Bearer YOUR_TOKEN"
      ]
    }
  }
}
```

**MCP Inspector**: run `npx @modelcontextprotocol/inspector`, choose Streamable HTTP, enter the address and the header `Authorization: Bearer YOUR_TOKEN`.

## 3. Check it works

Eight tools should appear: `search_restaurants`, `get_menu`, `add_to_cart`, `view_cart`, `preview_order`, `place_order`, `track_order`, `cancel_order`.

| Say | Expect |
|---|---|
| Find me paneer and add one | With a dairy allergy, it is refused and safe dishes are offered |
| Add a safe dish, then show the order | A preview with the total. Nothing is ordered yet |
| Yes, place it | One order, with an order id |
| Where is my order? | Its stage and minutes left |
| Cancel my order | Works only before the kitchen starts, about 90 seconds |

## If it fails

- **`invalid_token` when you open `/mcp` in a browser**: this is correct. A browser sends no token. The address is for agents.

- **401**: the token is missing, wrong or older than 7 days. Make a new one.
- **No tools**: restart the app after saving the file, and check the address ends in `/mcp`.
