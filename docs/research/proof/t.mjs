import { Client as C1 } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport as T1 } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { Client as C2, StreamableHTTPClientTransport as T2 } from '@modelcontextprotocol/client'
import { createMCPClient } from '@ai-sdk/mcp'
const url = new URL('http://localhost:4010/mcp'), hd = t => ({ requestInit: { headers: { Authorization: 'Bearer ' + t } } })
const r0 = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' })
console.log('no token ->', r0.status, r0.headers.get('www-authenticate')?.slice(0, 60))
const run = async (name, c) => {
  const call = async (n, a = {}) => (await c.callTool({ name: n, arguments: a })).structuredContent
  const tl = await c.listTools()
  console.log(name, 'tools', tl.tools.map(t => t.name).join(), 'typed out', tl.tools.every(t => t.outputSchema), 'ui', JSON.stringify(tl.tools[1]._meta))
  console.log(name, 'allergen', JSON.stringify(await call('add_to_cart', { dish_id: 'peanut', qty: 1 })))
  await call('add_to_cart', { dish_id: 'dal', qty: 1 })
  console.log(name, 'fake id', JSON.stringify(await call('place_order', { confirmation_id: 'cnf_x' })))
  const p = await call('preview_order'); await call('add_to_cart', { dish_id: 'naan', qty: 2 })
  console.log(name, 'cart changed', JSON.stringify(await call('place_order', { confirmation_id: p.confirmation_id })))
  const p2 = await call('preview_order')
  console.log(name, 'ok', JSON.stringify(await call('place_order', { confirmation_id: p2.confirmation_id })), 'again', JSON.stringify(await call('place_order', { confirmation_id: p2.confirmation_id })))
  return p2.confirmation_id
}
const a = new C1({ name: 'old', version: '1' }); await a.connect(new T1(url, hd('tk_a'))); const id = await run('v1 client', a)
const b = new C2({ name: 'new', version: '1' }, { versionNegotiation: { mode: 'auto' } }); await b.connect(new T2(url, hd('tk_b'))); await run('v2 client', b)
console.log('v2 negotiated', b.getNegotiatedProtocolVersion?.(), '| v1 negotiated', a.transport?.protocolVersion ?? a.transport?._protocolVersion)
console.log('other user id ->', JSON.stringify((await b.callTool({ name: 'place_order', arguments: { confirmation_id: id } })).structuredContent))
const m = await createMCPClient({ transport: { type: 'http', url: url.href, headers: { Authorization: 'Bearer tk_c' } } }); console.log('ai-sdk tools', Object.keys(await m.tools()).join()); await m.close(); process.exit(0)
