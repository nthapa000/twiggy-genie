import { describe, expect, test } from 'vitest'
import { db, fails, person } from '../kit'
import { put } from '@/svc/cart'
import { menus, search } from '@/svc/catalog'
import { show } from '@/genie/show'

// seen live: dishes from three kitchens were offered while the cart could take only one
async function inCart(u: Awaited<ReturnType<typeof person>>, place: string) {
  const m = (await menus(db)).find((x) => x.place.name === place)!
  await put(db, u, { dish_id: m.dishes.find((d) => d.name.startsWith('Paneer Butter Masala'))!.id })
  return m
}
const shown = (r: object) =>
  show('search_restaurants', { ok: true, ...r }).flatMap((e) =>
    e.type === 'plates' ? e.plates.map((p) => p.place) : [],
  )

describe('one order, one kitchen', () => {
  test('with a cart, only its kitchen is suggested', async () => {
    const u = await person()
    await inCart(u, 'Dosa Co 25')
    const r = await search(db, u, { query: 'paneer' })
    expect(r.restaurants[0]?.name).toBe('Dosa Co 25')
    expect(new Set(shown(r))).toEqual(new Set(['Dosa Co 25']))
  })
  test('without a cart, two kitchens with several dishes each, not one dish from six', async () => {
    const u = await person()
    const places = shown(await search(db, u, { query: 'paneer' }))
    expect(new Set(places).size).toBe(2)
    expect(places.length).toBeGreaterThan(3)
  })
  test('with a cart, a refused dish is replaced from its kitchen', async () => {
    const u = await person()
    const m = (await menus(db)).find((x) => x.place.name === 'Dosa Co 25')!
    await inCart(u, 'Dosa Co 25')
    const d = m.dishes.find((x) => x.name.startsWith('Kadai Paneer') && !x.jain)!
    const e = await fails(put(db, u, { dish_id: d.id, diet: 'jain' }))
    const alt = e.extra.alternatives as { restaurant: string }[]
    expect(alt.length).toBeGreaterThan(0)
    expect(new Set(alt.map((a) => a.restaurant))).toEqual(new Set(['Dosa Co 25']))
  })
})
