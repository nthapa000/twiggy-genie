import { describe, expect, test } from 'vitest'
import { mid } from '@/core/eta'
import { check } from '@/core/guard'
import { matchTable, rate } from '@/core/match'
import type { Guest } from '@/core/match'
import { loadMenus } from '@/data/load'

const g = (id: string, o: Partial<Guest> = {}): Guest => ({ id, diet: 'nonveg', avoid: [], cap: null, wish: '', ...o })
const menus = loadMenus()
const city = (c: string) => menus.filter((m) => m.place.city === c)

describe('table match', () => {
  test('the dry run in the plan: 0.42 and 0.61', () => {
    expect(rate([0.3, 0.9, 0.9])).toBeCloseTo(0.42, 2)
    expect(rate([0.6, 0.7, 0.6])).toBeCloseTo(0.61, 2)
  })
  test('every plate is safe for its own person, in every city', () => {
    const table = [
      g('asha', { diet: 'jain' }),
      g('ravi', { avoid: ['peanut'] }),
      g('meera', { diet: 'veg', cap: 260 }),
      g('sam', { diet: 'eggetarian', avoid: ['dairy'] }),
    ]
    for (const c of ['Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Chennai', 'Pune']) {
      const r = matchTable(city(c), table, mid(city(c).map((m) => m.place)))
      expect(r.best.length, c).toBeGreaterThan(0)
      for (const p of r.best[0]!.plates) {
        const who = table.find((x) => x.id === p.guest)!
        expect(check(p.dish, who).ok).toBe(true)
        if (who.cap) expect(p.dish.price).toBeLessThanOrEqual(who.cap)
      }
    }
  })
  test('a place that fails one person is dropped with a reason', () => {
    const r = matchTable(
      city('Bengaluru'),
      [g('asha', { diet: 'jain' }), g('ravi')],
      mid(city('Bengaluru').map((m) => m.place)),
    )
    const street = r.dropped.find((x) => x.place.cuisine === 'Street Food' && x.place.open)
    expect(street).toMatchObject({ guest: 'asha', code: 'diet' })
    expect(r.dropped.find((x) => !x.place.open)?.code).toBe('closed')
  })
  test('the hardest person counts most, not the average', () => {
    const a = rate([0.1, 1, 1, 1]),
      b = rate([0.6, 0.6, 0.6, 0.6])
    expect(b).toBeGreaterThan(a)
  })
  test('nobody at the table means no answer', () =>
    expect(matchTable(city('Pune'), [], { lat: 18.5, lng: 73.8 }).best).toEqual([]))
})
