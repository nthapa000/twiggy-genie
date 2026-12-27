// every finding of the second review, written as a failing test before the fix
import { and, eq } from 'drizzle-orm'
import { describe, expect, test } from 'vitest'
import { db, fails, person } from '../kit'
import { dishes, users } from '@/db/schema'
import { menuOf, menus, search } from '@/svc/catalog'
import { put, view } from '@/svc/cart'
import { history, place, preview } from '@/svc/order'
import { GET as list } from '@/app/api/restaurants/route'
import { POST as add } from '@/app/api/cart/items/route'
import { mint, update, who } from '@/svc/auth'
import type { User } from '@/svc/auth'

const all = await menus(db)
const dish = (city: string, name: string) =>
  all
    .filter((m) => m.place.city === city && m.place.open)
    .flatMap((m) => m.dishes)
    .find((d) => d.name.startsWith(name))!
const again = async (u: User) => (await db.select().from(users).where(eq(users.id, u.id)))[0]!

describe('a tight limit', () => {
  test('is not called unsafe, and alternatives keep to it', async () => {
    const r = await search(db, await person({ city: 'Hyderabad', diet: 'veg' }), { query: 'biryani', max_price: 150 })
    expect(r.message).not.toMatch(/none is safe/)
    expect(r.message).toMatch(/cheapest is \d+/)
    expect(r.alternatives.every((d) => d.price <= 150)).toBe(true)
    const s = await search(db, await person({ city: 'Mumbai' }), { query: 'a dessert under 100' })
    expect(s.alternatives.every((d) => d.price <= 100)).toBe(true)
  })
})

describe('rules an agent sends', () => {
  test('get_menu applies them', async () => {
    const u = await person()
    const jain = await menuOf(db, u, { restaurant_id: 'R001', diet: 'jain' })
    expect(jain.dishes.every((d) => d.jain)).toBe(true)
    const nut = await menuOf(db, u, { restaurant_id: 'R001', avoid_allergens: ['peanut'] })
    expect(nut.dishes.flatMap((d) => d.allergens)).not.toContain('peanut')
  })
  test('a new rule that hits the cart names the dish to remove', async () => {
    const u = await person()
    const rice = dish('Bengaluru', 'Lemon Rice')
    const other = all.find((m) => m.place.id === rice.placeId)!.dishes.find((d) => d.allergens?.length === 0)!
    await put(db, u, { dish_id: rice.id, quantity: 1 })
    const e = await fails(put(db, u, { dish_id: other.id, quantity: 1, avoid_allergens: ['peanut'] }))
    expect(e).toMatchObject({ code: 'ALLERGEN_BLOCK', extra: { remove: [rice.id] } })
    expect(e.next).toContain(rice.id)
    const p = await fails(preview(db, u))
    expect(p.next).toContain(rice.id)
    await put(db, u, { dish_id: rice.id, quantity: 0 })
    expect((await put(db, u, { dish_id: other.id, quantity: 1 })).lines).toHaveLength(1)
  })
})

describe('a second yes covers only what was said', () => {
  async function big(u: User) {
    const d = dish('Bengaluru', 'Dal Makhani')
    await put(db, u, { dish_id: d.id, quantity: 12 })
    const one = await place(db, u, (await preview(db, u)).confirmation_id)
    return { d, one }
  }
  test('the first answer says it needs a second yes', async () => {
    const { one } = await big(await person())
    expect(one).toMatchObject({ ok: false, placed: false, code: 'NEEDS_SECOND_YES' })
  })
  test('a new allergen nobody labels needs a new preview', async () => {
    const u = await person()
    const { d, one } = await big(u)
    await put(db, u, { dish_id: d.id, quantity: 12, mode: 'set', avoid_allergens: ['sesame'] })
    expect((await fails(place(db, u, one.confirmation_id!))).code).toBe('CART_CHANGED')
  })
  test('a lower budget needs a new preview', async () => {
    const u = await person()
    const { one } = await big(u)
    await update(db, u.id, { budget: 300 })
    expect((await fails(place(db, await again(u), one.confirmation_id!))).code).toBe('CART_CHANGED')
  })
  test('the profile is read inside the order, not before it', async () => {
    const u = await person()
    await put(db, u, { dish_id: dish('Bengaluru', 'Lemon Rice').id, quantity: 1 })
    const p = await preview(db, u)
    await update(db, u.id, { allergens: ['peanut'] })
    // u is the copy read before the change
    await fails(place(db, u, p.confirmation_id))
    expect(await history(db, u)).toEqual([])
  })
})

describe('tests that must notice', () => {
  test('a dish that turned unsafe after the preview is stopped at place time', async () => {
    const u = await person({ allergens: ['soy'] })
    const d = dish('Pune', 'Masala Dosa') ?? dish('Bengaluru', 'Masala Dosa')
    const v = await person({ allergens: ['soy'], city: all.find((m) => m.place.id === d.placeId)!.place.city })
    await put(db, v, { dish_id: d.id, quantity: 1 })
    const p = await preview(db, v)
    await db
      .update(dishes)
      .set({ allergens: ['soy'] })
      .where(eq(dishes.id, d.id))
    expect((await fails(place(db, v, p.confirmation_id))).code).toBe('ALLERGEN_BLOCK')
    await db
      .update(dishes)
      .set({ allergens: d.allergens })
      .where(and(eq(dishes.id, d.id)))
    expect(await history(db, u)).toEqual([])
  })
  test('history shows only your own orders', async () => {
    const a = await person(),
      b = await person()
    await put(db, a, { dish_id: dish('Bengaluru', 'Masala Dosa').id, quantity: 1 })
    await place(db, a, (await preview(db, a)).confirmation_id)
    expect(await history(db, a)).toHaveLength(1)
    expect(await history(db, b)).toEqual([])
  })
})

describe('small things', () => {
  test('quantity 0 removes, cart replies say what to do, the address reads once', async () => {
    const u = await person()
    const d = dish('Bengaluru', 'Masala Dosa')
    const c = await put(db, u, { dish_id: d.id, quantity: 1 })
    expect(c.next).toMatch(/preview_order/)
    expect((await preview(db, u)).deliver_to).toBe('City centre, Bengaluru')
    expect((await put(db, u, { dish_id: d.id, quantity: 0 })).lines).toEqual([])
    expect((await view(db, u)).message).toMatch(/empty/)
  })
  const call = async (u: User) => ({ authorization: `Bearer ${await mint(db, u.id, 'mcp', 1)}` })
  const none = { params: Promise.resolve({}) }
  test('the web filter takes allergens as text', async () => {
    const u = await person()
    const r = await list(
      new Request('http://x/api/restaurants?avoid_allergens=peanut,soy', { headers: await call(u) }),
      none,
    )
    expect(r.status).toBe(200)
  })
  test('an odd Origin header is refused, not a crash', async () => {
    const r = await add(
      new Request('http://x/api/cart/items', { method: 'POST', body: '{}', headers: { origin: 'null' } }),
      none,
    )
    expect(r.status).toBe(403)
    expect(await who(db, 'nothing')).toBeNull()
  })
})
