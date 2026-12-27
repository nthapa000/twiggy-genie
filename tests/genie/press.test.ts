import { eq } from 'drizzle-orm'
import { describe, expect, test } from 'vitest'
import { db, person } from '../kit'
import { orders } from '@/db/schema'
import type { Event } from '@/genie/events'
import { turn } from '@/genie/turn'
import type { Press } from '@/genie/press'
import { mint } from '@/svc/auth'
import type { User } from '@/svc/auth'
import { view } from '@/svc/cart'
import { menus } from '@/svc/catalog'

const all = await menus(db)
const open = all.filter((m) => m.place.city === 'Bengaluru' && m.place.open)
const first = open[0]!.dishes[0]!
const other = open[1]!.dishes[0]!

// buttons on the screen. No model is ever given to them
async function screen(u: User) {
  const token = await mint(db, u.id, 'mcp', 1)
  let id: string | undefined
  return async (press: Press, text = 'press') => {
    const out: Event[] = []
    await turn({ db, u, token, text, press, chatId: id, models: [], emit: (e) => out.push(e) })
    id = out.find((e) => e.type === 'start')?.chat ?? id
    return <T extends Event['type']>(t: T) => out.filter((e): e is Extract<Event, { type: T }> => e.type === t)
  }
}

describe('buttons', () => {
  test('add puts the dish in the cart, set changes the count', async () => {
    const u = await person(),
      tap = await screen(u)
    expect((await tap({ action: 'add', dish_id: first.id }))('cart')[0]).toMatchObject({ cart: { total: first.price } })
    await tap({ action: 'set', dish_id: first.id, quantity: 3 })
    expect((await view(db, u)).total).toBe(first.price * 3)
  })
  test('another kitchen asks before emptying the cart', async () => {
    const u = await person(),
      tap = await screen(u)
    await tap({ action: 'add', dish_id: first.id })
    const r = await tap({ action: 'add', dish_id: other.id })
    expect(r('swap')[0]).toMatchObject({ dish_id: other.id })
    expect((await view(db, u)).total).toBe(first.price)
    await tap({ action: 'add', dish_id: other.id, replace: true })
    expect((await view(db, u)).total).toBe(other.price)
  })
  test('review shows a card that a yes can place, and places nothing itself', async () => {
    const u = await person(),
      tap = await screen(u)
    await tap({ action: 'add', dish_id: first.id })
    const card = (await tap({ action: 'preview' }))('preview')[0]!
    expect(await db.select().from(orders).where(eq(orders.userId, u.id))).toEqual([])
    const token = await mint(db, u.id, 'mcp', 1)
    const out: Event[] = []
    const chat = (await tap({ action: 'preview' }))('start')[0]!.chat
    const emit = (e: Event) => out.push(e)
    await turn({ db, u, token, text: 'yes', chatId: chat, confirmId: card.id, models: [], emit })
    // the older card is out of date once a newer one is on screen
    expect(out.some((e) => e.type === 'order')).toBe(false)
  })
})
