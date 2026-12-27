import { eq } from 'drizzle-orm'
import { MockLanguageModelV4 } from 'ai/test'
import { describe, expect, test } from 'vitest'
import { db, person } from '../kit'
import { orders } from '@/db/schema'
import type { Event } from '@/genie/events'
import { allowed } from '@/genie/gate'
import { reply } from '@/genie/http'
import type { Press } from '@/genie/press'
import { turn } from '@/genie/turn'
import { mint, who } from '@/svc/auth'
import type { User } from '@/svc/auth'
import { view } from '@/svc/cart'
import { menus } from '@/svc/catalog'

const all = await menus(db)
const open = all.filter((m) => m.place.city === 'Bengaluru' && m.place.open)
const dishes = open.flatMap((m) => m.dishes)
const named = (n: string) => dishes.find((d) => d.name.startsWith(n))!
const nutty = dishes.find((d) => d.allergens?.includes('peanut'))!

// one person at one screen, with no model
async function screen(u: User) {
  const token = await mint(db, u.id, 'mcp', 1)
  let id: string | undefined
  return async (text: string, o: { press?: Press; confirmId?: string } = {}) => {
    const out: Event[] = []
    await turn({ db, u, token, text, chatId: id, models: [], emit: (e) => out.push(e), ...o })
    id = out.find((e) => e.type === 'start')?.chat ?? id
    const of = <T extends Event['type']>(t: T) => out.filter((e): e is Extract<Event, { type: T }> => e.type === t)
    return {
      of,
      text: of('text')
        .map((e) => e.text)
        .join(''),
    }
  }
}
const add = (id: string, quantity = 1): { press: Press } => ({ press: { action: 'add', dish_id: id, quantity } })
const review = { press: { action: 'preview' } as Press }
const mine = (u: User) => db.select().from(orders).where(eq(orders.userId, u.id))
async function ordered(u: User) {
  const say = await screen(u)
  await say('add', add(named('Masala Dosa').id))
  await say('review', review)
  await say('yes')
  return say
}

describe('an allergy said late still counts', () => {
  test('a dish already in the cart cannot be ordered after it', async () => {
    const u = await person(),
      say = await screen(u)
    await say('add', add(nutty.id))
    await say('wait, I am allergic to peanuts')
    const r = await say('review', review)
    expect(r.of('preview')).toEqual([])
    await say('yes')
    expect(await mine(u)).toEqual([])
  })
})

describe('a yes answers only the card', () => {
  test('not after a question about another kitchen', async () => {
    const u = await person(),
      say = await screen(u)
    await say('add', add(open[0]!.dishes[0]!.id))
    await say('review', review)
    expect((await say('add', add(open[1]!.dishes[0]!.id))).of('swap')).toHaveLength(1)
    await say('yes')
    expect(await mine(u)).toEqual([])
  })
})

describe('cancel needs to be meant', () => {
  test.each(["please don't cancel my order", 'can I cancel it later if I want?', 'cancel, do not place this one'])(
    '%s',
    async (t) => {
      const u = await person(),
        say = await ordered(u)
      await say(t)
      expect((await mine(u))[0]?.cancelledAt).toBeNull()
      expect(allowed('cancel_order', "don't cancel my order")).toBe(false)
    },
  )
  test.each(['cancel my order', 'cancel the order', 'please cancel it', 'order cancel kar do'])('%s', async (t) => {
    const u = await person(),
      say = await ordered(u)
    await say(t)
    expect((await mine(u))[0]?.cancelledAt).not.toBeNull()
  })
  test('with a card waiting, cancel drops the card and not the older order', async () => {
    const u = await person(),
      say = await ordered(u)
    await say('add', add(named('Masala Dosa').id))
    await say('review', review)
    await say('cancel')
    await say('yes')
    expect(await mine(u)).toHaveLength(1)
    expect((await mine(u))[0]?.cancelledAt).toBeNull()
  })
})

describe('the second card', () => {
  test('keeps the address and the checks, and only it asks again', async () => {
    const u = await person(),
      say = await screen(u)
    await say('add', add(named('Dal Makhani').id, 12))
    const one = (await say('review', review)).of('preview')[0]!
    expect(one.second).toBe(false)
    const two = (await say('yes', { confirmId: one.id })).of('preview')[0]!
    expect(two).toMatchObject({ second: true, deliver_to: one.deliver_to, checks: one.checks })
  })
})

describe('changing the cart with no model', () => {
  async function two() {
    const u = await person(),
      say = await screen(u)
    await say('add', add(named('Masala Dosa').id))
    return { u, say }
  }
  const count = async (u: User) => (await view(db, u)).lines.reduce((n, l) => n + l.quantity, 0)
  test.each([
    ['make that two', 2],
    ['double it', 2],
    ['one more please', 2],
    ['make it six', 6],
    ['ek aur', 2],
  ])('%s', async (t, n) => {
    const { u, say } = await two()
    await say(t)
    expect(await count(u)).toBe(n)
  })
  test.each(['remove it', 'remove the dosa', 'dosa hata do'])('%s', async (t) => {
    const { u, say } = await two()
    await say(t)
    expect(await count(u)).toBe(0)
  })
  test('a swap offers other dishes and takes nothing out yet', async () => {
    const { u, say } = await two()
    const r = await say('swap the dosa for something less spicy')
    expect(r.of('plates')[0]?.plates.length).toBeGreaterThan(0)
    expect(r.text).toMatch(/take out|remove/i)
    expect(await count(u)).toBe(1)
  })
})

describe('the public endpoint', () => {
  const req = (ip: string) => new Request('http://x/api/genie', { headers: { 'x-real-ip': ip } })
  const read = async (r: Response) => ({ text: await r.text(), cookie: r.headers.get('set-cookie') ?? '' })
  test('a guest who picks another city is moved there', async () => {
    const a = await read(await reply(db, req('10.0.0.1'), '', { text: 'hello', city: 'Bengaluru' }, []))
    const token = a.cookie.match(/twiggy=([^;]+)/)![1]!
    await read(await reply(db, req('10.0.0.1'), token, { text: 'hello', city: 'Pune' }, []))
    expect((await who(db, token))?.city).toBe('Pune')
  })
  test('one address cannot spend the whole day of model calls', async () => {
    process.env.GENIE_IP_CAP = '2'
    let calls = 0
    const model = new MockLanguageModelV4({
      doStream: async () => {
        calls++
        throw new Error('down')
      },
    })
    for (let i = 0; i < 4; i++)
      await read(await reply(db, req('10.0.0.2'), '', { text: 'dosa' }, [{ name: 'm', model }]))
    delete process.env.GENIE_IP_CAP
    expect(calls).toBe(2)
  })
})
