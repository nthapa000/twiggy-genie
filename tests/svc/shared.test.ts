import { describe, expect, test } from 'vitest'
import { db } from '../kit'
import { menus } from '@/svc/catalog'
import { cartLink } from '@/core/link'
import { picks, shared } from '@/svc/share'

const all = await menus(db)
const [one, two] = all.filter((m) => m.dishes.length > 1)
const [a, b] = one!.dishes
const other = two!.dishes[0]!

describe('a cart link', () => {
  test('carries only dish ids and quantities', () => {
    const link = cartLink([
      { dish_id: a!.id, quantity: 2 },
      { dish_id: b!.id, quantity: 1 },
    ])
    expect(link).toBe(`/cart?d=${a!.id}.2,${b!.id}.1`)
    expect(picks(link.split('=')[1])).toEqual([
      { id: a!.id, qty: 2 },
      { id: b!.id, qty: 1 },
    ])
  })
  test('junk in the address is dropped', () => {
    expect(picks(undefined)).toEqual([])
    expect(picks(['D0001.1'])).toEqual([])
    expect(picks('D0001.0,D0001.99,x.1,<b>.1,D0002.2,D0002.3')).toEqual([{ id: 'D0002', qty: 2 }])
    expect(picks(Array.from({ length: 50 }, (_, i) => `D${1000 + i}.1`).join(','))).toHaveLength(20)
  })
  test('names and prices come from the database, from one restaurant', async () => {
    const c = await shared(db, [
      { id: a!.id, qty: 2 },
      { id: other.id, qty: 1 },
      { id: 'D9999', qty: 1 },
    ])
    expect(c).toMatchObject({ place: one!.place.name, total: a!.price * 2 })
    expect(c!.lines).toMatchObject([{ name: a!.name, qty: 2 }])
    expect(await shared(db, [{ id: 'D9999', qty: 1 }])).toBeNull()
  })
})
