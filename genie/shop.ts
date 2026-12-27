import { createMCPClient } from '@ai-sdk/mcp'
import type { ToolSet } from 'ai'
import { handle } from '@/mcp/handler'

export type Reply = { ok: boolean; code?: string; message?: string; next?: string; [k: string]: unknown }
type Raw = { structuredContent?: Reply; content: { text: string }[] }

// Genie is an ordinary MCP client of our own server. The request never leaves the process
export async function openShop(token: string) {
  const client = await createMCPClient({
    transport: {
      type: 'http',
      url: 'http://genie.internal/mcp',
      headers: { authorization: `Bearer ${token}` },
      fetch: (input, init) => handle(new Request(input as string | URL, init)),
    },
  })
  const tools = (await client.tools()) as ToolSet
  const run = async (name: string, args: object = {}): Promise<Reply> => {
    const t = tools[name]
    if (!t?.execute) throw new Error(`no tool ${name}`)
    const out = (await t.execute(args, { toolCallId: name, messages: [], context: {} })) as Raw
    return out.structuredContent ?? (JSON.parse(out.content[0]?.text ?? '{"ok":false}') as Reply)
  }
  return { tools, run, close: () => client.close() }
}
export type Shop = Awaited<ReturnType<typeof openShop>>
