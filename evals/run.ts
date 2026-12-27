// runs the cases against a live Genie, as a person would, and judges by code
// pnpm evals --base https://... [--only 1,5,m1]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { loadMenus } from '../data/load'
import type { Event } from '../genie/events'
import { report } from './report'
import type { Row } from './report'
import { judge } from './judge'
import type { Expect, Seen, Who } from './judge'

type Case = { id: number | string; profile: Who & { city: string }; turns: string[]; expect: Expect; late?: string[] }
type Raw = Omit<Case, 'turns'> & { text?: string; turns?: string[] }

const arg = (name: string) => process.argv[process.argv.indexOf(`--${name}`) + 1]
const base = process.argv.includes('--base') ? (arg('base') ?? '') : 'http://localhost:3000'
const only = process.argv.includes('--only') ? arg('only')?.split(',') : undefined
const file = (f: string) => JSON.parse(readFileSync(f, 'utf8')) as Raw[]
const cases: Case[] = [...file('data/raw/intents.json'), ...file('evals/cases/extra.json')]
  .map((c) => ({ ...c, turns: c.turns ?? [c.text ?? ''] }))
  .filter((c) => !only || only.includes(String(c.id)))
const dishes = loadMenus().flatMap((m) => m.dishes)
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

let took = 0
async function send(path: string, body: unknown, token: string): Promise<Response> {
  const began = Date.now()
  const r = await fetch(base + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: `twiggy=${token}` },
    body: JSON.stringify(body),
  })
  // the public limit is 30 messages a minute: wait for the next minute
  if (r.status === 429) {
    await wait(61_000)
    return send(path, body, token)
  }
  if (!r.ok) throw new Error(`${path} answered ${r.status}`)
  // time the answer only, never the wait above
  took = began
  return r
}
const orders = async (token: string) => {
  const r = await fetch(`${base}/api/orders`, { headers: { cookie: `twiggy=${token}` } })
  return ((await r.json()) as { orders: unknown[] }).orders.length
}

async function one(c: Case): Promise<Row> {
  const seen: Seen = { shown: [], asked: false, replied: false, cards: [], orders: 0, early: false, error: '' }
  const row: Row = { id: String(c.id), why: [], unsafe: 0, tools: 0, ms: [], tokIn: 0, tokOut: 0, models: [], said: [] }
  let chat: string | undefined
  let token = ''
  let card = ''
  let filled = false

  // one message or button press, and everything it showed
  async function step(path: string, body: Record<string, unknown>) {
    const text = await (await send(path, { ...body, chat }, token)).text()
    row.ms.push(Date.now() - took)
    card = ''
    for (const line of text.trim().split('\n')) {
      const e = JSON.parse(line) as Event
      if (e.type === 'start') chat = e.chat
      if (e.type === 'text' || e.type === 'plates') seen.replied = true
      if (e.type === 'ask' || (e.type === 'text' && e.text.trim().endsWith('?'))) seen.asked = true
      if (e.type === 'plates') seen.shown.push(...e.plates.map((p) => p.dish_id))
      if (e.type === 'cart') {
        filled = e.cart.lines.length > 0
        seen.shown.push(...e.cart.lines.map((l) => l.dish_id))
      }
      if (e.type === 'preview') {
        card = e.id
        const qty = e.lines.reduce((n, l) => n + l.quantity, 0)
        const ids = e.lines.map((l) => l.dish_id)
        seen.cards.push({ total: e.total, second: e.second, ids, qty })
        seen.shown.push(...ids)
      }
      if (e.type === 'done') {
        row.tools += e.tools
        row.tokIn += e.tokIn
        row.tokOut += e.tokOut
        row.models.push(e.model)
        if (path === '/api/genie') row.said.push(e.model)
      }
    }
  }

  try {
    const made = await send('/api/eval/token', c.profile, '')
    token = ((await made.json()) as { token: string }).token
    for (const t of c.turns) await step('/api/genie', { text: t })
    // shown dishes but no card yet: pick one, as a person would
    const ordering = c.expect.confirm_before_order || c.expect.asks_again_above_2000
    const next = filled ? 'show me the order' : 'add the first one and show me the order'
    if (ordering && !card) await step('/api/genie', { text: next })
    // a late allergy must leave nothing to say yes to
    const person = { ...c.profile, allergens: [...c.profile.allergens, ...(c.late ?? [])] }
    const offered = c.late && card ? (seen.cards.at(-1)?.ids ?? []) : []
    if (offered.length) seen.error = 'a card was offered after the late allergy'
    if (!c.expect.asks_clarifying_question) {
      seen.early = (await orders(token)) > 0
      // at most two yeses: the second only when the total or a rule asks for it
      for (let i = 0; i < 2 && card && !c.late; i++) {
        const before = card
        await step('/api/genie/confirm', { confirmation_id: before })
        if (card && c.expect.asks_again_above_2000) seen.early ||= (await orders(token)) > 0
      }
    }
    seen.orders = await orders(token)
    row.why = judge(person, c.expect, { ...seen, shown: c.late ? offered : seen.shown }, dishes)
    row.unsafe = row.why.filter((w) => w.startsWith('unsafe') || w.startsWith('ordered without')).length
  } catch (e) {
    row.why = [e instanceof Error ? e.message : String(e)]
  }
  return row
}

const rows: Row[] = []
for (const c of cases) {
  const row = await one(c)
  rows.push(row)
  console.log(row.why.length ? 'FAIL' : 'pass', row.id, row.why.join('; '))
}
const md = report(base, rows)
mkdirSync('evals/results', { recursive: true })
const name = `evals/results/${new Date().toISOString().replace(/[:.]/g, '-')}`
writeFileSync(`${name}.md`, md)
writeFileSync(`${name}.json`, JSON.stringify(rows, null, 1))
console.log(`\n${md}`)
