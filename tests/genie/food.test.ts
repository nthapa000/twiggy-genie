import { describe, expect, test } from 'vitest'
import { show } from '@/genie/show'

// seen live: Chettinad Chicken was drawn with the green veg mark
describe('each dish on screen says what it is', () => {
  test('the type travels with the dish', () => {
    const d = (dish_id: string, type: string) => ({ dish_id, name: dish_id, price: 1, spice: 1, type })
    const out = show('search_restaurants', {
      ok: true,
      restaurants: [{ name: 'A', dishes: [d('x', 'nonveg'), d('y', 'egg'), d('z', 'veg')] }],
    })
    const list = out.find((e) => e.type === 'plates')
    expect(list?.type === 'plates' && list.plates.map((p) => p.type)).toEqual(['nonveg', 'egg', 'veg'])
  })
})
