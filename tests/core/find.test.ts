import { describe, expect, test } from 'vitest'
import { find } from '@/core/find'
import { mid } from '@/core/eta'
import { check } from '@/core/guard'
import type { Rules } from '@/core/types'
import { norm } from '@/core/words'
import { loadMenus } from '@/data/load'

const menus = loadMenus()
const inCity = (c: string) => menus.filter((m) => m.place.city === c)
const go = (c: string, wish: Parameters<typeof find>[1], r: Partial<Rules> = {}) =>
  find(inCity(c), wish, { diet: r.diet ?? 'nonveg', avoid: norm(r.avoid ?? []) }, mid(inCity(c).map((m) => m.place)))

describe('find', () => {
  test('the sentence from the brief', () => {
    const r = go('Bengaluru', { maxPrice: 300, maxEta: 30, minSpice: 3 }, { diet: 'veg', avoid: ['peanut'] })
    const d = r.hits.flatMap((h) => h.dishes)
    expect(d.length).toBeGreaterThan(0)
    for (const x of d) {
      expect(x.dish.price).toBeLessThanOrEqual(300)
      expect(x.eta).toBeLessThanOrEqual(30)
      expect(x.dish.spice).toBeGreaterThanOrEqual(3)
      expect(x.dish.veg).toBe('veg')
      expect(x.dish.allergens).not.toContain('peanut')
    }
  })
  test('closed places never appear, but a named one is reported', () => {
    expect(go('Bengaluru', {}).hits.some((h) => !h.place.open)).toBe(false)
    expect(go('Bengaluru', { query: 'Spice Junction 13' }).closed.map((p) => p.id)).toEqual(['R013'])
  })
  test('a wanted dish that is unsafe is counted with the reason, not hidden silently', () => {
    const r = go('Chennai', { query: 'prawn curry' }, { avoid: ['shellfish'] })
    expect(r.hits).toEqual([])
    expect(r.blocked.count).toBeGreaterThan(0)
    expect(r.blocked.words).toEqual(['shellfish'])
  })
  test('plurals and sizes do not matter', () => {
    const r = go('Mumbai', { query: 'paneer biryanis' })
    expect(r.loose).toBe(false)
    expect(r.hits.flatMap((h) => h.dishes).every((x) => x.dish.name.startsWith('Paneer Biryani'))).toBe(true)
  })
  test('Pune has no biryani kitchen, so the nearest dishes are marked as not exact', () => {
    const r = go('Pune', { query: '10 paneer biryanis for the office' })
    expect(r.loose).toBe(true)
    expect(r.hits.length).toBeGreaterThan(0)
  })
  test('a cuisine word works as a query', () => {
    expect(new Set(go('Hyderabad', { query: 'south indian food' }).hits.map((h) => h.place.cuisine))).toEqual(
      new Set(['South Indian']),
    )
    expect(new Set(go('Bengaluru', { query: 'a dessert' }).hits.map((h) => h.place.cuisine))).toEqual(
      new Set(['Desserts']),
    )
  })
  test('no dessert kitchen in Hyderabad means an honest empty answer', () =>
    expect(go('Hyderabad', { query: 'dessert' }).hits).toEqual([]))
  test('a food no kitchen makes gives nothing, not everything', () =>
    expect(go('Mumbai', { query: 'cheese pizza' }).hits).toEqual([]))
  test('no Chinese kitchen in Hyderabad: say what is open instead', () => {
    const r = go('Hyderabad', { cuisine: 'chinese' })
    expect(r.hits).toEqual([])
    expect(r.kinds).toEqual(['Biryani', 'Healthy', 'Seafood', 'South Indian'])
  })
  test('every Chinese dish has soy, so an allergic person is told why', () => {
    const r = go('Pune', { query: 'chinese food' }, { diet: 'veg', avoid: ['soy'] })
    expect(r.hits).toEqual([])
    expect(r.blocked.words).toContain('soy')
  })
  test('a place that does not exist is not matched to a stranger', () => {
    expect(go('Bengaluru', { query: 'Spice House 7' }).hits.map((h) => h.place.name)).not.toContain('Dosa Junction 7')
  })
  test('counts for the ticket strip add up', () => {
    const { seen } = go('Bengaluru', {}, { diet: 'veg' })
    expect(seen).toMatchObject({ places: 20, open: 18 })
    const want = inCity('Bengaluru')
      .filter((m) => m.place.open)
      .flatMap((m) => m.dishes)
      .filter((d) => check(d, { diet: 'veg', avoid: [] }).ok).length
    expect(seen.safe).toBe(want)
  })
})
