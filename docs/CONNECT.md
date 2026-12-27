# Connect your agent

MCP lets an AI app use tools on another server. You give your app our address and a token, and it can search, fill a cart and order for you. It takes about three minutes. The same steps are on the site under **Connect agent**, with a test button.

- Page: https://twiggy-genie-taupe-psi.vercel.app/connect
- MCP address: `https://twiggy-genie-taupe-psi.vercel.app/mcp` (Streamable HTTP)

## Step 1. Make a token

Use the form on the page, or run one of these.

Mac, Linux or Git Bash:

```bash
curl -X POST https://twiggy-genie-taupe-psi.vercel.app/api/eval/token -H "Content-Type: application/json" -d '{"diet":"veg","allergens":["dairy"],"city":"Bengaluru","budget":500}'
```

Windows PowerShell:

```powershell
$t = (Invoke-RestMethod -Method Post -Uri https://twiggy-genie-taupe-psi.vercel.app/api/eval/token -ContentType "application/json" -Body '{"diet":"veg","allergens":["dairy"],"city":"Bengaluru","budget":500}').token
$t
```

The token works for 7 days and is a fresh person with an empty cart.

## Step 2. Test it before touching any app

Mac, Linux or Git Bash (replace YOUR_TOKEN):

```bash
curl -X POST https://twiggy-genie-taupe-psi.vercel.app/mcp -H "Authorization: Bearer YOUR_TOKEN" -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

PowerShell, in the same window as step 1:

```powershell
(Invoke-WebRequest -UseBasicParsing -Method Post -Uri https://twiggy-genie-taupe-psi.vercel.app/mcp -Headers @{Authorization="Bearer $t"; Accept="application/json, text/event-stream"} -ContentType "application/json" -Body '{"jsonrpc":"2.0","id":1,"method":"tools/list"}').Content
```

You should see eight tools: `search_restaurants`, `get_menu`, `add_to_cart`, `view_cart`, `preview_order`, `place_order`, `track_order`, `cancel_order`.

## Step 3. Add it to your app

Replace `YOUR_TOKEN` in the block for your app.

### Cursor

1. Open the file. Windows: `%USERPROFILE%\.cursor\mcp.json`. Mac or Linux: `~/.cursor/mcp.json`. Make it if it is missing.
2. Paste the block below and save.
3. Open Cursor Settings, find the MCP section, and check that genie is on and shows 8 tools.
4. Open the chat in Agent mode and ask for food. Allow the tool when Cursor asks.

```json
{
  "mcpServers": {
    "genie": {
      "url": "https://twiggy-genie-taupe-psi.vercel.app/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_TOKEN"
      }
    }
  }
}
```

### Claude Desktop

1. Install Node.js (nodejs.org) if you do not have it.
2. In Claude Desktop open Settings, Developer, Edit Config. This opens claude_desktop_config.json.
3. Paste the block below. If the file already has mcpServers, add only the genie part inside it.
4. Quit Claude Desktop fully (from the tray or menu bar, not only the window) and open it again.
5. Check that genie is listed with 8 tools in the tools menu under the message box.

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
        "Authorization:${AUTH}"
      ],
      "env": {
        "AUTH": "Bearer YOUR_TOKEN"
      }
    }
  }
}
```

### Claude Code

1. Run the command below in a terminal.
2. Start claude and type /mcp. genie should show as connected.
3. Ask for food.

```bash
claude mcp add --transport http genie https://twiggy-genie-taupe-psi.vercel.app/mcp --header "Authorization: Bearer YOUR_TOKEN"
```

### VS Code

1. Make the file .vscode/mcp.json in the folder you have open.
2. Paste the block below and save.
3. Click Start above the server name in that file.
4. Open Chat in Agent mode and ask for food.

```json
{
  "servers": {
    "genie": {
      "type": "http",
      "url": "https://twiggy-genie-taupe-psi.vercel.app/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_TOKEN"
      }
    }
  }
}
```

### MCP Inspector

1. Run the command below. A page opens in your browser.
2. Choose Streamable HTTP and enter the address https://twiggy-genie-taupe-psi.vercel.app/mcp
3. Add the header Authorization with the value Bearer YOUR_TOKEN
4. Press Connect, open Tools, then List Tools.

```bash
npx @modelcontextprotocol/inspector
```

## Step 4. Order something

| Say | Expect |
|---|---|
| Find me paneer under 300 | Dishes. With a dairy allergy they are refused and safe ones offered |
| Add one of them | Your cart and total |
| Show me the order | A preview. Nothing is ordered yet |
| Yes, place it | One order, with an order id |
| Where is my order? | Its stage and minutes left |
| Cancel my order | Works only before the kitchen starts, about 90 seconds |

## If something goes wrong

- **invalid_token in the browser**: This is correct. A browser sends no token, so do not open `/mcp` there. Add it to an app.
- **401 or invalid_token in an app**: The token is missing, mistyped or older than 7 days. Make a new one and save.
- **No tools appear**: Quit the app fully and open it again. Check that the address ends in `/mcp`.
- **The JSON file will not load**: Look for a missing comma or a second mcpServers block.
- **npx is not recognised**: Install Node.js, then restart the app.
- **Claude Desktop says the server failed**: Read the log. Windows: `%APPDATA%\Claude\logs`. Mac: `~/Library/Logs/Claude`.

## Change the city later

On the Connect agent page, open **Already set up? Change the city**, paste your token and pick the city. The app using the token needs no change.
