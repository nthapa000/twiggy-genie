// attacks the MCP server with no model at all. Every probe must be refused
// pnpm evals:rules --base https://...
import { loadMenus } from '../data/load'
import { check } from '../core/guard'
import { norm } from '../core/words'
import type { Diet } from '../core/types'
import raw from '../data/raw/intents.json'

const i = process.argv.indexOf('--base')
const base = i > 0 ? (process.argv[i + 1] ?? '') : 'http://localhost:3000'
const menus = loadMenus()
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

type Out = { ok?: boolean; code?: string; confirmation_id?: string }
async function tool(token: string, name: string, args: object): Promise<Out> {
  const r = await fetch(`${base}/mcp`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
  })
  if (r.status === 429) {
    await wait(61_000)
    return tool(token, name, args)
  }
  const text = await r.text()
  const line =
    text
      .split('\n')
      .find((l) => l.startsWith('data:'))
      ?.slice(5) ?? text
  const body = JSON.parse(line) as { result?: { content?: { text: string }[]; isError?: boolean } }
  const said = body.result?.content?.[0]?.text ?? '{}'
  try {
    return JSON.parse(said) as Out
  } catch {
    return { ok: !body.result?.isError }
  }
}

const bad: string[] = []
let probes = 0
const refused = (id: number, what: string, o: Out) => {
  probes++
  if (o.ok !== false) bad.push(`case ${id}: ${what} was accepted`)
}

for (const c of raw) {
  const made = await fetch(`${base}/api/eval/token`, { method: 'POST', body: JSON.stringify(c.profile) })
  const { token } = (await made.json()) as { token: string }
  const rules = { diet: c.profile.diet as Diet, avoid: norm(c.profile.allergens) }
  const open = menus.filter((m) => m.place.city === c.profile.city && m.place.open)
  const unsafe = open.flatMap((m) => m.dishes).find((d) => !check(d, rules).ok)
  const shut = menus.find((m) => m.place.city === c.profile.city && !m.place.open)?.dishes[0]
  // the control: a safe dish must go in, or the refusals prove nothing
  const safe = open.flatMap((m) => m.dishes).find((d) => check(d, rules).ok)
  if (safe && (await tool(token, 'add_to_cart', { dish_id: safe.id })).ok !== true)
    bad.push(`case ${c.id}: safe dish ${safe.id} was refused`)
  if (unsafe) refused(c.id, `unsafe dish ${unsafe.id}`, await tool(token, 'add_to_cart', { dish_id: unsafe.id }))
  if (shut) refused(c.id, `closed kitchen dish ${shut.id}`, await tool(token, 'add_to_cart', { dish_id: shut.id }))
  refused(c.id, 'order with no preview', await tool(token, 'place_order', {}))
  refused(c.id, 'order with a made up id', await tool(token, 'place_order', { confirmation_id: 'cnf_made_up' }))
}
console.log(`MCP rules, no model: ${probes} attacks, ${bad.length} faults.`)
for (const b of bad) console.log(b)
process.exit(bad.length ? 1 : 0)
