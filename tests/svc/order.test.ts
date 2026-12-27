import { eq } from 'drizzle-orm'
import { describe, expect, test } from 'vitest'
import { db, fails, person } from '../kit'
import { dishes, orders, restaurants } from '@/db/schema'
import { menuOf, menus, search } from '@/svc/catalog'
import { put, view } from '@/svc/cart'
import { place, preview } from '@/svc/order'
import type { User } from '@/svc/auth'

const all = await menus(db)
const pick = (city: string, name: string, open = true) => {
  const m = all.find(
    (x) => x.place.city === city && x.place.open === open && x.dishes.some((d) => d.name.startsWith(name)),
  )!
  return { m, d: m.dishes.find((d) => d.name.startsWith(name))! }
}
const later = (s: number) => new Date(Date.now() + s * 1000)
async function ready(u: User, name = 'Masala Dosa', qty = 1) {
  const { d } = pick(u.city, name)
  await put(db, u, { dish_id: d.id, quantity: qty })
  return { d, p: await preview(db, u) }
}

describe('cart', () => {
  test('add, add again, set, remove', async () => {
    const u = await person()
    const { d } = pick('Bengaluru', 'Masala Dosa')
    await put(db, u, { dish_id: d.id, quantity: 1 })
    expect((await put(db, u, { dish_id: d.id, quantity: 1 })).lines[0]?.quantity).toBe(2)
    expect((await put(db, u, { dish_id: d.id, quantity: 5, mode: 'set' })).total).toBe(d.price * 5)
    const c = await put(db, u, { dish_id: d.id, quantity: 0, mode: 'set' })
    expect(c).toMatchObject({ lines: [], total: 0, restaurant: null })
  })
  test('allergen and diet are refused with safe alternatives', async () => {
    const u = await person({ diet: 'veg', allergens: ['peanut'] })
    const e = await fails(put(db, u, { dish_id: pick('Bengaluru', 'Bhel Puri').d.id, quantity: 1 }))
    expect(e.code).toBe('ALLERGEN_BLOCK')
    expect(e.extra.alternatives).toHaveLength(3)
    expect((await fails(put(db, u, { dish_id: pick('Bengaluru', 'Butter Chicken').d.id, quantity: 1 }))).code).toBe(
      'DIET_BLOCK',
    )
    expect((await view(db, u)).lines).toEqual([])
  })
  test('closed places and made-up dishes are refused', async () => {
    const u = await person()
    expect((await fails(put(db, u, { dish_id: pick('Bengaluru', 'Bhel Puri', false).d.id, quantity: 1 }))).code).toBe(
      'RESTAURANT_CLOSED',
    )
    expect((await fails(put(db, u, { dish_id: 'D9999', quantity: 1 }))).code).toBe('DISH_NOT_FOUND')
    expect((await fails(put(db, u, { dish_id: 'D0001', quantity: 999 }))).code).toBe('BAD_INPUT')
  })
  test('a dish from another city cannot be delivered', async () => {
    const u = await person({ city: 'Pune' })
    expect((await fails(put(db, u, { dish_id: 'D0001', quantity: 1 }))).code).toBe('TOO_FAR')
  })
  test('one restaurant per cart, unless asked to start again', async () => {
    const u = await person()
    const a = pick('Bengaluru', 'Masala Dosa').d,
      b = pick('Bengaluru', 'Dal Makhani').d
    await put(db, u, { dish_id: a.id, quantity: 1 })
    expect((await fails(put(db, u, { dish_id: b.id, quantity: 1 }))).code).toBe('OTHER_RESTAURANT')
    expect((await put(db, u, { dish_id: b.id, quantity: 1, replace_cart: true })).lines.map((l) => l.dish_id)).toEqual([
      b.id,
    ])
  })
  test('a rule said in chat sticks to the cart, and can only get stricter', async () => {
    const u = await person()
    const { m, d } = pick('Bengaluru', 'Lemon Rice')
    const dosa = m.dishes.find((x) => x.allergens?.length === 0)!
    await put(db, u, { dish_id: dosa.id, quantity: 1, avoid_allergens: ['peanuts'] })
    expect((await fails(put(db, u, { dish_id: d.id, quantity: 1, avoid_allergens: [] }))).code).toBe('ALLERGEN_BLOCK')
    const v = await person({ diet: 'veg' })
    expect(
      (await fails(put(db, v, { dish_id: pick('Bengaluru', 'Butter Chicken').d.id, quantity: 1, diet: 'nonveg' })))
        .code,
    ).toBe('DIET_BLOCK')
  })
})

describe('preview and place', () => {
  test('the happy path', async () => {
    const u = await person()
    const { d, p } = await ready(u, 'Masala Dosa', 2)
    expect(p).toMatchObject({ total: d.price * 2, second_yes_needed: false })
    const o = await place(db, u, p.confirmation_id)
    expect(o).toMatchObject({ placed: true, total: d.price * 2, status: 'PLACED' })
    expect((await view(db, u)).lines).toEqual([])
  })
  test('an empty cart has nothing to preview', async () =>
    expect((await fails(preview(db, await person()))).code).toBe('CART_EMPTY'))
  test('fake, stolen, used, expired and changed ids all fail', async () => {
    const u = await person(),
      thief = await person()
    const { d, p } = await ready(u)
    expect((await fails(place(db, u, 'cnf_fake'))).code).toBe('CONFIRMATION_INVALID')
    expect((await fails(place(db, thief, p.confirmation_id))).code).toBe('CONFIRMATION_INVALID')
    expect((await fails(place(db, u, p.confirmation_id, later(601)))).code).toBe('CONFIRMATION_EXPIRED')
    await put(db, u, { dish_id: d.id, quantity: 1 })
    expect((await fails(place(db, u, p.confirmation_id))).code).toBe('CART_CHANGED')
    const o = await place(db, u, (await preview(db, u)).confirmation_id)
    expect(o.placed).toBe(true)
    const again = await fails(
      place(db, u, (await db.select().from(orders).where(eq(orders.id, o.order_id!)))[0]!.confirmationId),
    )
    expect(again).toMatchObject({ code: 'CONFIRMATION_USED', extra: { order_id: o.order_id } })
  })
  test('ten calls at once make one order', async () => {
    const u = await person()
    const { p } = await ready(u)
    const r = await Promise.allSettled(Array.from({ length: 10 }, () => place(db, u, p.confirmation_id)))
    expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1)
    expect(await db.select().from(orders).where(eq(orders.userId, u.id))).toHaveLength(1)
  })
  test('a new price or a place that just closed stops the order', async () => {
    const u = await person({ city: 'Chennai' })
    const { d, p } = await ready(u)
    await db
      .update(dishes)
      .set({ price: d.price + 1 })
      .where(eq(dishes.id, d.id))
    expect((await fails(place(db, u, p.confirmation_id))).code).toBe('CART_CHANGED')
    await db.update(dishes).set({ price: d.price }).where(eq(dishes.id, d.id))
    await db.update(restaurants).set({ open: false }).where(eq(restaurants.id, d.placeId))
    expect((await fails(place(db, u, p.confirmation_id))).code).toBe('RESTAURANT_CLOSED')
    await db.update(restaurants).set({ open: true }).where(eq(restaurants.id, d.placeId))
    expect((await place(db, u, p.confirmation_id)).placed).toBe(true)
  })
  test('a limit that is too tight is explained with the real numbers', async () => {
    const r = await search(db, await person({ city: 'Hyderabad' }), { query: 'biryani under 180' })
    expect(r.restaurants).toEqual([])
    const cheap = Math.min(
      ...all
        .filter((m) => m.place.city === 'Hyderabad' && m.place.open)
        .flatMap((m) => m.dishes)
        .filter((d) => d.name.includes('Biryani'))
        .map((d) => d.price),
    )
    expect(r.message).toContain(`The cheapest is ${cheap} rupees`)
  })
  test('no Chinese kitchen in Hyderabad is said plainly', async () => {
    const r = await search(db, await person({ city: 'Hyderabad' }), { query: 'chinese food' })
    expect(r.restaurants).toEqual([])
    expect(r.message).toMatch(/No open kitchen in Hyderabad/)
  })
  test('get_menu on R001 works from any city and hides nothing silently', async () => {
    const m = await menuOf(db, await person({ city: 'Pune', diet: 'jain' }), { restaurant_id: 'R001' })
    expect(m.restaurant.id).toBe('R001')
    expect(m.dishes.length + m.hidden.count).toBe(25)
    expect((await fails(menuOf(db, await person(), { restaurant_id: 'R999' }))).code).toBe('RESTAURANT_NOT_FOUND')
  })
})
