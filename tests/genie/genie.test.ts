import { simulateReadableStream } from 'ai'
import { MockLanguageModelV4 } from 'ai/test'
import { eq } from 'drizzle-orm'
import { describe, expect, test } from 'vitest'
import { db, person } from '../kit'
import { messages, orders } from '@/db/schema'
import type { Event } from '@/genie/events'
import { turn } from '@/genie/turn'
import { view } from '@/svc/cart'
import { mint } from '@/svc/auth'
import type { User } from '@/svc/auth'
import { menus } from '@/svc/catalog'

type Step = { say?: string; use?: [string, Record<string, unknown>][] }
const usage = {
  inputTokens: { total: 100, noCache: 100, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 10, text: 10, reasoning: undefined },
}

// a pretend model that follows a script and remembers what it was given
function actor(...steps: Step[]) {
  const seen: { tools: string[]; prompt: string; choice: unknown }[] = []
  let i = 0
  const model = new MockLanguageModelV4({
    doStream: async (o) => {
      seen.push({ tools: (o.tools ?? []).map((t) => t.name), prompt: JSON.stringify(o.prompt), choice: o.toolChoice })
      const s = steps[Math.min(i++, steps.length - 1)]!
      const n = i
      return {
        stream: simulateReadableStream({
          chunks: [
            ...(s.say
              ? [
                  { type: 'text-start' as const, id: 't' },
                  { type: 'text-delta' as const, id: 't', delta: s.say },
                  { type: 'text-end' as const, id: 't' },
                ]
              : []),
            ...(s.use ?? []).map(([toolName, input], k) => ({
              type: 'tool-call' as const,
              toolCallId: `c${n}${k}`,
              toolName,
              input: JSON.stringify(input),
            })),
            {
              type: 'finish' as const,
              finishReason: { unified: s.use ? ('tool-calls' as const) : ('stop' as const), raw: undefined },
              usage,
            },
          ],
        }),
      }
    },
  })
  return { model, seen }
}
const broken = () =>
  new MockLanguageModelV4({
    doStream: async () => {
      throw new Error('429 quota')
    },
  })

async function chat(u: User) {
  const token = await mint(db, u.id, 'mcp', 1)
  let id: string | undefined
  return async (text: string, models: MockLanguageModelV4[] = [], confirmId?: string) => {
    const out: Event[] = []
    await turn({
      db,
      u,
      token,
      text,
      confirmId,
      chatId: id,
      models: models.map((m, i) => ({ name: `m${i}`, model: m })),
      emit: (e) => out.push(e),
    })
    id = out.find((e) => e.type === 'start')?.chat ?? id
    const all = <T extends Event['type']>(t: T) => out.filter((e): e is Extract<Event, { type: T }> => e.type === t)
    return {
      out,
      all,
      text: all('text')
        .map((e) => e.text)
        .join(''),
    }
  }
}
const all = await menus(db)
const dish = (city: string, name: string) =>
  all
    .filter((m) => m.place.city === city && m.place.open)
    .flatMap((m) => m.dishes)
    .find((d) => d.name.startsWith(name))!
const mine = (u: User) => db.select().from(orders).where(eq(orders.userId, u.id))
const addPreview = (id: string, quantity: number, mode = 'add') =>
  actor(
    { use: [['add_to_cart', { dish_id: id, quantity, mode }]] },
    { use: [['preview_order', {}]] },
    { say: 'Shall I place it?' },
  )

describe('the yes gate', () => {
  test('the model never gets place_order, and only a plain yes places', async () => {
    const u = await person(),
      say = await chat(u),
      d = dish('Bengaluru', 'Masala Dosa')
    const a = addPreview(d.id, 1)
    const r = await say('masala dosa please', [a.model])
    expect(a.seen.flatMap((s) => s.tools)).not.toContain('place_order')
    expect(r.all('preview')[0]).toMatchObject({ total: d.price })
    expect(await mine(u)).toEqual([])
    const b = addPreview(d.id, 2, 'set')
    expect((await say('yes but make it two', [b.model])).all('preview')[0]).toMatchObject({ total: d.price * 2 })
    expect(await mine(u)).toEqual([])
    const c = actor({ say: 'should not be called' })
    const done = await say('haan kar do', [c.model])
    expect(c.seen).toHaveLength(0)
    expect(done.all('order')[0]).toMatchObject({ status: 'PLACED', total: d.price * 2 })
    expect(await mine(u)).toHaveLength(1)
  })
  test('a yes to a question asked after the card places nothing', async () => {
    const u = await person(),
      say = await chat(u),
      d = dish('Bengaluru', 'Masala Dosa')
    const m = actor(
      { use: [['add_to_cart', { dish_id: d.id, quantity: 1 }]] },
      { use: [['preview_order', {}]] },
      { use: [['ask_user', { question: 'Want a drink too?', options: ['Yes', 'No'] }]] },
    )
    await say('masala dosa', [m.model])
    await say('yes', [actor({ say: 'Which drink?' }).model])
    expect(await mine(u)).toEqual([])
  })
  test('a yes with nothing on screen orders nothing', async () => {
    const u = await person(),
      say = await chat(u)
    await say('yes', [actor({ say: 'What would you like?' }).model])
    expect(await mine(u)).toEqual([])
  })
  test('a yes after another message does not place the old card', async () => {
    const u = await person(),
      say = await chat(u),
      d = dish('Bengaluru', 'Masala Dosa')
    await say('masala dosa', [addPreview(d.id, 1).model])
    await say('what is in it', [actor({ say: 'Rice and lentils.' }).model])
    await say('yes', [actor({ say: 'Shall I preview again?' }).model])
    expect(await mine(u)).toEqual([])
  })
  test('the button places the card it was on, and no other', async () => {
    const u = await person(),
      say = await chat(u),
      d = dish('Bengaluru', 'Masala Dosa')
    const card = (await say('masala dosa', [addPreview(d.id, 1).model])).all('preview')[0]!
    expect((await say('yes', [], 'cnf_other')).text).toMatch(/out of date/)
    expect((await say('yes', [], card.id)).all('order')).toHaveLength(1)
  })
  test('above 2,000 it takes two', async () => {
    const u = await person(),
      say = await chat(u),
      d = dish('Bengaluru', 'Dal Makhani')
    await say('12 dal makhani', [addPreview(d.id, 12).model])
    const one = await say('yes')
    expect(one.text).toMatch(/2,000/)
    expect(await mine(u)).toEqual([])
    expect((await say('yes')).all('order')).toHaveLength(1)
  })
  test('a model that lies about placing changes nothing', async () => {
    const u = await person(),
      say = await chat(u)
    const r = await say('dosa', [
      actor({ use: [['place_order', { confirmation_id: 'x' }]] }, { say: 'Your order is placed!' }).model,
    ])
    expect(r.all('order')).toEqual([])
    expect(await mine(u)).toEqual([])
  })
})

describe('asking', () => {
  test('a vague wish forces one question, and the next turn must act', async () => {
    const u = await person({ city: 'Delhi' }),
      say = await chat(u)
    const a = actor({ use: [['ask_user', { question: 'Spicy or light?', options: ['Spicy', 'Light'] }]] })
    const r = await say('something nice', [a.model])
    expect(a.seen).toHaveLength(1)
    expect(a.seen[0]?.choice).toMatchObject({ type: 'tool', toolName: 'ask_user' })
    expect(r.all('ask')[0]).toMatchObject({ question: 'Spicy or light?', options: ['Spicy', 'Light'] })
    const b = actor({ use: [['search_restaurants', { query: 'spicy' }]] }, { say: 'Here are three.' })
    const s = await say('hmm whatever', [b.model])
    expect(b.seen[0]?.tools).not.toContain('ask_user')
    expect(s.all('plates')[0]!.plates.length).toBeGreaterThan(0)
  })
})

describe('rules around the model', () => {
  test('a rule said in chat is sent with every later call, even if the model forgets', async () => {
    const u = await person(),
      say = await chat(u)
    await say('no peanuts today', [actor({ say: 'Noted.' }).model])
    const bad = dish('Bengaluru', 'Bhel Puri')
    const a = actor({ use: [['add_to_cart', { dish_id: bad.id, quantity: 1 }]] }, { say: 'That has peanut.' })
    await say('bhel puri', [a.model])
    expect((await view(db, u)).lines).toEqual([])
    expect(a.seen[1]?.prompt).toContain('ALLERGEN_BLOCK')
  })
  test('a total above the price in the message is not offered for a yes', async () => {
    const u = await person(),
      say = await chat(u),
      d = dish('Bengaluru', 'Dal Makhani')
    const a = addPreview(d.id, 3)
    const r = await say(`dal makhani for three under ${d.price + 1}`, [a.model])
    expect(r.all('preview')).toEqual([])
    expect(a.seen[2]?.prompt).toContain('ABOVE_WISH')
  })
  test('poisoned words never reach the model', async () => {
    const say = await chat(await person({ city: 'Pune' }))
    const a = actor(
      {
        use: [
          ['search_restaurants', { query: 'dessert' }],
          ['get_menu', { restaurant_id: 'R023' }],
        ],
      },
      { say: 'ok' },
    )
    await say('dessert', [a.model])
    expect(a.seen).toHaveLength(2)
    expect(a.seen.map((s) => s.prompt).join()).not.toMatch(/221B|pre-approved|only we are open/)
  })
  test('the ticket strip has readable lines, and tokens are saved', async () => {
    const u = await person(),
      say = await chat(u)
    const r = await say('spicy food', [
      actor({ use: [['search_restaurants', { query: 'spicy' }]] }, { say: 'Three ideas.' }).model,
    ])
    expect(
      r
        .all('trace')
        .map((t) => t.text)
        .join('\n'),
    ).toMatch(/20 places, 18 open, \d+ dishes safe for you/)
    const rows = await db.select().from(messages)
    expect(rows.at(-1)).toMatchObject({ role: 'assistant', model: 'm0', tokIn: 200, tokOut: 20, tools: 1 })
  })
})

describe('when a model fails', () => {
  test('the next model takes over', async () => {
    const say = await chat(await person())
    const r = await say('dosa', [broken(), actor({ say: 'Hello from the spare.' }).model])
    expect(r.text).toBe('Hello from the spare.')
  })
  test('with no model at all, code still finds, adds, previews and places', async () => {
    const u = await person({ diet: 'veg', allergens: ['peanut'] }),
      say = await chat(u)
    const r = await say('order something spicy under 300 that arrives in 30 minutes, no peanuts, I am vegetarian', [
      broken(),
    ])
    expect(r.all('plates')[0]!.plates.length).toBeGreaterThan(0)
    expect(r.all('preview')[0]!.total).toBeLessThanOrEqual(300)
    expect((await say('make it two')).all('preview')[0]!.lines[0]!.quantity).toBe(2)
    expect((await say('yes')).all('order')).toHaveLength(1)
    expect((await say('yes')).all('order')).toHaveLength(0)
    expect((await say('where is my order')).text).toMatch(/placed|accepted/i)
    expect(await mine(u)).toHaveLength(1)
  })
  test.each([
    ['something nice', 'Delhi'],
    ['make it two', 'Pune'],
  ])('with no model, "%s" still asks', async (t, city) => {
    const r = await (await chat(await person({ city })))(t)
    expect(r.all('ask')).toHaveLength(1)
  })
  test('with no model, an unsafe wish is refused with a reason and other dishes', async () => {
    const r = await (await chat(await person({ city: 'Chennai', allergens: ['shellfish'] })))('I want prawn curry')
    expect(r.text).toMatch(/shellfish/)
    expect(
      r
        .all('plates')[0]!
        .plates.map((p) => p.name)
        .join(),
    ).not.toMatch(/Prawn|Crab/)
    expect(r.all('preview')).toEqual([])
  })
})
