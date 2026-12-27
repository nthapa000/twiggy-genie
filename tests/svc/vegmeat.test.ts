import { describe, expect, test } from 'vitest'
import { db, person } from '../kit'
import { put } from '@/svc/cart'
import { menus } from '@/svc/catalog'
import { preview } from '@/svc/order'
import { unsure } from '@/core/guard'

// seen live: a veg Medu Vada asked twice because nobody lists "chicken"
async function cart(avoid: string[], veg: boolean) {
  const u = await person({ allergens: avoid })
  const m = (await menus(db)).find((x) => x.place.city === 'Bengaluru' && x.place.open)!
  const d = (await menus(db))
    .filter((x) => x.place.city === 'Bengaluru' && x.place.open)
    .flatMap((x) => x.dishes)
    .find((x) => (veg ? x.veg === 'veg' : x.veg === 'nonveg' && !/chicken/i.test(x.name)) && x.allergens)!
  expect(m).toBeDefined()
  await put(db, u, { dish_id: d.id })
  return preview(db, u)
}

describe('the green mark rules out meat', () => {
  test('a veg dish needs no second yes for a chicken allergy', async () => {
    const r = await cart(['chicken'], true)
    expect(r.checks.join(' ')).toMatch(/Vegetarian, so no chicken/)
    expect(r.checks.join(' ')).not.toMatch(/not checked/)
    expect(r.lines.map((l) => l.type)).toEqual(['veg'])
  })
  test('it says nothing about sesame', async () => {
    const r = await cart(['sesame'], true)
    expect(r.checks.join(' ')).toMatch(/do not list sesame/)
  })
  test('a non-veg dish may still hide it', async () => {
    const r = await cart(['chicken'], false)
    expect(r.checks.join(' ')).toMatch(/do not list chicken/)
  })
  test('one non-veg dish among veg ones is enough to ask', () => {
    const rules = { diet: 'nonveg' as const, avoid: ['chicken'] }
    const d = (veg: 'veg' | 'nonveg') => ({ veg }) as never
    expect(unsure(rules, [d('veg'), d('nonveg')])).toEqual(['chicken'])
    expect(unsure(rules, [d('veg')])).toEqual([])
    expect(unsure(rules)).toEqual(['chicken'])
  })
})
