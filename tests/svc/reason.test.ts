import { describe, expect, test } from 'vitest'
import { db, fails, person } from '../kit'
import { put } from '@/svc/cart'
import { menus, search } from '@/svc/catalog'

describe('a refusal names its reason', () => {
  test('search says which rule blocked the dishes', async () => {
    const u = await person({ allergens: ['chicken'] })
    const r = await search(db, u, { query: 'chicken biryani' })
    expect(r.blocked.why).toEqual(['chicken is on the allergy list in your profile'])
    expect(r.message).toContain('chicken is on the allergy list in your profile')
  })
  test('so does the cart', async () => {
    const u = await person({ diet: 'veg' })
    const m = (await menus(db)).find(
      (x) => x.place.city === u.city && x.place.open && x.dishes.some((d) => d.veg === 'nonveg'),
    )!
    const d = m.dishes.find((x) => x.veg === 'nonveg')!
    const e = await fails(put(db, u, { dish_id: d.id, quantity: 1 }))
    expect(e.message).toContain('Your profile says vegetarian.')
  })
})
