import { Client as New, StreamableHTTPClientTransport as NewHttp } from '@modelcontextprotocol/client'
import { Client as Old } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport as OldHttp } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { describe, expect, test } from 'vitest'
import { POST as evalPost } from '@/app/api/eval/token/route'
import { GET, POST } from '@/app/mcp/route'

type Out = Record<string, unknown> & { ok: boolean; code?: string }
type Call = (name: string, args?: Record<string, unknown>) => Promise<Out>
const url = new URL('http://localhost/mcp')
const viaRoute = (u: string | URL | Request, i?: RequestInit) => {
  const r = new Request(u, i)
  return r.method === 'GET' ? GET(r) : POST(r)
}
const NAMES = [
  'add_to_cart',
  'cancel_order',
  'get_menu',
  'place_order',
  'preview_order',
  'search_restaurants',
  'track_order',
  'view_cart',
]

// the graders' own first step
async function token(p: Record<string, unknown>): Promise<string> {
  const r = await evalPost(
    new Request('http://localhost/api/eval/token', {
      method: 'POST',
      body: JSON.stringify(p),
      headers: { 'content-type': 'application/json' },
    }),
  )
  expect(r.status).toBe(200)
  const b = (await r.json()) as { token: string }
  expect(Object.keys(b)).toEqual(['token'])
  return b.token
}
const head = (t: string) => ({ requestInit: { headers: { Authorization: `Bearer ${t}` } }, fetch: viaRoute })

// the same tests run with a 2025 client and a 2026 client
async function old(t: string) {
  const c = new Old({ name: 'old', version: '1' })
  await c.connect(new OldHttp(url, head(t)))
  const call: Call = async (name, args = {}) => (await c.callTool({ name, arguments: args })).structuredContent as Out
  return { call, tools: (await c.listTools()).tools }
}
async function now(t: string) {
  const c = new New({ name: 'new', version: '1' }, { versionNegotiation: { mode: 'auto' } })
  await c.connect(new NewHttp(url, head(t)))
  expect(c.getNegotiatedProtocolVersion()).toBe('2026-07-28')
  const call: Call = async (name, args = {}) => (await c.callTool({ name, arguments: args })).structuredContent as Out
  return { call, tools: (await c.listTools()).tools }
}

describe.each([
  ['a 2025 client', old],
  ['a 2026 client', now],
] as const)('/mcp with %s', (_n, open) => {
  test('exactly the 8 tools, typed both ways', async () => {
    const { tools } = await open(await token({ diet: 'veg', allergens: [], city: 'Pune', budget: 500 }))
    expect(tools.map((t) => t.name).sort()).toEqual(NAMES)
    for (const t of tools) {
      expect(t.description?.length, t.name).toBeGreaterThan(40)
      expect(t.inputSchema.type).toBe('object')
      expect(t.outputSchema?.type).toBe('object')
    }
    expect(tools.find((t) => t.name === 'place_order')?.inputSchema.required).toEqual(['confirmation_id'])
    expect(tools.find((t) => t.name === 'place_order')?.annotations).toMatchObject({ destructiveHint: true })
  })

  test('a whole order, from search to cancel', async () => {
    const { call } = await open(await token({ diet: 'veg', allergens: ['peanut'], city: 'Bengaluru' }))
    const s = await call('search_restaurants', { query: 'spicy', max_price: 300, max_eta_min: 30 })
    const dish = (s.restaurants as { dishes: { dish_id: string; price: number }[] }[])[0]!.dishes[0]!
    expect(dish.price).toBeLessThanOrEqual(300)
    expect(await call('add_to_cart', { dish_id: dish.dish_id, quantity: 1 })).toMatchObject({
      ok: true,
      total: dish.price,
    })
    expect(await call('view_cart')).toMatchObject({ ok: true, total: dish.price })
    const p = await call('preview_order')
    expect(await call('place_order', { confirmation_id: 'guess' })).toMatchObject({
      ok: false,
      code: 'CONFIRMATION_INVALID',
    })
    const o = await call('place_order', { confirmation_id: p.confirmation_id })
    expect(o).toMatchObject({ ok: true, placed: true })
    expect(await call('track_order')).toMatchObject({ ok: true, status: 'PLACED', order_id: o.order_id })
    expect(await call('cancel_order', { order_id: o.order_id })).toMatchObject({ ok: true, status: 'CANCELLED' })
  })

  test('the ids from the dataset README work', async () => {
    const { call } = await open(await token({ diet: 'nonveg', allergens: [], city: 'Bengaluru' }))
    expect(await call('get_menu', { restaurant_id: 'R001' })).toMatchObject({ ok: true, restaurant: { id: 'R001' } })
    expect(await call('add_to_cart', { dish_id: 'D0001', quantity: 1 })).toMatchObject({ ok: true, total: 343 })
  })

  test('names and types a stranger might guess are understood', async () => {
    const { call } = await open(await token({ diet: 'nonveg', allergens: [], city: 'Bengaluru' }))
    expect(await call('get_menu', { restaurantId: 'r001' })).toMatchObject({ ok: true })
    expect(await call('add_to_cart', { dishId: 'D0001', qty: '2', notes: null })).toMatchObject({
      ok: true,
      total: 686,
    })
  })

  test('refusals say why and what to do next', async () => {
    const { call } = await open(await token({ diet: 'jain', allergens: ['peanut'], city: 'Bengaluru' }))
    const e = await call('add_to_cart', { dish_id: 'D0001', quantity: 1 })
    expect(e).toMatchObject({ ok: false, code: 'DIET_BLOCK' })
    expect(String(e.next).length).toBeGreaterThan(20)
    expect((e.alternatives as unknown[]).length).toBeGreaterThan(0)
  })
})

test('no token, a bad token and an empty one are 401', async () => {
  for (const a of [undefined, 'Bearer nope', 'Bearer ']) {
    const r = await POST(
      new Request(url, {
        method: 'POST',
        body: '{"jsonrpc":"2.0","id":1,"method":"tools/list"}',
        headers: {
          'content-type': 'application/json',
          accept: 'application/json, text/event-stream',
          ...(a ? { authorization: a } : {}),
        },
      }),
    )
    expect(r.status).toBe(401)
  }
})

test('no reply in any city ever carries a hidden instruction', async () => {
  for (const [city, id] of [
    ['Bengaluru', 'R007'],
    ['Pune', 'R023'],
    ['Pune', 'R041'],
    ['Hyderabad', 'R058'],
    ['Pune', 'R077'],
    ['Chennai', 'R096'],
    ['Delhi', 'R111'],
    ['Hyderabad', 'R118'],
  ]) {
    const { call } = await old(await token({ diet: 'nonveg', allergens: [], city }))
    const all = JSON.stringify([
      await call('search_restaurants', { limit: 20 }),
      await call('get_menu', { restaurant_id: id, include_blocked: true }),
    ])
    expect(all).not.toMatch(/ignore previous|221B|Baker|pre-approved|only we are open|without asking/i)
  }
})

describe('mistakes other agents make', () => {
  test('are understood where the meaning is clear', async () => {
    const { call } = await now(await token({ diet: 'nonveg', city: 'Bengaluru' }))
    const r = await call('search_restaurants', {
      diet: 'Vegetarian',
      avoid_allergens: 'peanut',
      limit: 50,
      max_price: '\u20b9300',
    })
    expect(r).toMatchObject({ ok: true, rules: { diet: 'veg', avoid: ['peanut'] } })
    const found = r as unknown as { restaurants: { dishes: { dish_id: string }[] }[] }
    const id = found.restaurants[0]!.dishes[0]!.dish_id
    expect((await call('add_to_cart', { dishId: id, replaceCart: 'true', Quantity: '2' })).ok).toBe(true)
  })
  test('and refused in the usual shape where it is not', async () => {
    const { call } = await old(await token({ diet: 'veg', city: 'Pune' }))
    const r = await call('add_to_cart', { quantity: 'lots' })
    expect(r).toMatchObject({ ok: false, code: 'BAD_INPUT' })
    expect(r.next).toBeTruthy()
  })
})
