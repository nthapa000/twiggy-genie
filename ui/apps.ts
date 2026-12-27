// the setup for each app, with the address and token already filled in
export type App = { name: string; steps: string[]; code: string }

const json = (o: object) => JSON.stringify(o, null, 2)

export function apps(url: string, t: string): App[] {
  const auth = `Bearer ${t}`
  return [
    {
      name: 'Cursor',
      steps: [
        'Open the file. Windows: %USERPROFILE%\\.cursor\\mcp.json. Mac or Linux: ~/.cursor/mcp.json. Make it if it is missing.',
        'Paste the block below and save.',
        'Open Cursor Settings, find the MCP section, and check that genie is on and shows 8 tools.',
        'Open the chat in Agent mode and ask for food. Allow the tool when Cursor asks.',
      ],
      code: json({ mcpServers: { genie: { url, headers: { Authorization: auth } } } }),
    },
    {
      name: 'Claude Desktop',
      steps: [
        'Install Node.js (nodejs.org) if you do not have it.',
        'In Claude Desktop open Settings, Developer, Edit Config. This opens claude_desktop_config.json.',
        'Paste the block below. If the file already has mcpServers, add only the genie part inside it.',
        'Quit Claude Desktop fully (from the tray or menu bar, not only the window) and open it again.',
        'Check that genie is listed with 8 tools in the tools menu under the message box.',
      ],
      // the space sits in env, because Windows splits arguments at spaces
      code: json({
        mcpServers: {
          genie: {
            command: 'npx',
            args: ['-y', 'mcp-remote', url, '--header', 'Authorization:${AUTH}'],
            env: { AUTH: auth },
          },
        },
      }),
    },
    {
      name: 'Claude Code',
      steps: [
        'Run the command below in a terminal.',
        'Start claude and type /mcp. genie should show as connected.',
        'Ask for food.',
      ],
      code: `claude mcp add --transport http genie ${url} --header "Authorization: ${auth}"`,
    },
    {
      name: 'VS Code',
      steps: [
        'Make the file .vscode/mcp.json in the folder you have open.',
        'Paste the block below and save.',
        'Click Start above the server name in that file.',
        'Open Chat in Agent mode and ask for food.',
      ],
      code: json({ servers: { genie: { type: 'http', url, headers: { Authorization: auth } } } }),
    },
    {
      name: 'MCP Inspector',
      steps: [
        'Run the command below. A page opens in your browser.',
        `Choose Streamable HTTP and enter the address ${url}`,
        `Add the header Authorization with the value ${auth}`,
        'Press Connect, open Tools, then List Tools.',
      ],
      code: 'npx @modelcontextprotocol/inspector',
    },
  ]
}

export const HELP = [
  [
    'invalid_token in the browser',
    'This is correct. A browser sends no token, so do not open /mcp there. Add it to an app.',
  ],
  ['401 or invalid_token in an app', 'The token is missing, mistyped or older than 7 days. Make a new one and save.'],
  ['No tools appear', 'Quit the app fully and open it again. Check that the address ends in /mcp.'],
  ['The JSON file will not load', 'Look for a missing comma or a second mcpServers block.'],
  ['npx is not recognised', 'Install Node.js, then restart the app.'],
  [
    'Claude Desktop says the server failed',
    'Read the log. Windows: %APPDATA%\\Claude\\logs. Mac: ~/Library/Logs/Claude.',
  ],
]
