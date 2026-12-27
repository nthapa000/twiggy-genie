import * as fc from 'fast-check'
import { describe, expect, test } from 'vitest'
import { check, tighten, unsure } from '@/core/guard'
import type { Diet, Dish, Rules } from '@/core/types'
import { DIETS } from '@/core/types'
import { norm } from '@/core/words'
import { loadMenus } from '@/data/load'

const all = loadMenus().flatMap((m) => m.dishes)
const dish = (o: Partial<Dish>): Dish => ({
  id: 'D1',
  placeId: 'R1',
  name: 'Plain Rice',
  veg: 'veg',
  jain: false,
  spice: 1,
  allergens: [],
  price: 100,
  prep: 10,
  rating: 4,
  ...o,
})
const rules = (diet: Diet, ...w: string[]): Rules => ({ diet, avoid: norm(w) })

describe('words', () => {
  test.each([
    ['peanuts', ['peanut']],
    ['Moongphali', ['peanut']],
    ['groundnut', ['peanut']],
    ['milk', ['dairy']],
    ['lactose', ['dairy']],
    ['paneer', ['dairy']],
    ['tree nuts', ['tree_nut']],
    ['tree-nut', ['tree_nut']],
    ['kaju', ['tree_nut']],
    ['wheat', ['gluten']],
    ['soya', ['soy']],
    ['anda', ['egg']],
    ['prawns', ['shellfish']],
    ['nuts', ['peanut', 'tree_nut']],
    ['seafood', ['fish', 'shellfish']],
    ['  ', []],
  ])('%s means %j', (w, out) => expect(norm([w])).toEqual(out))

  test('a word we have never seen is kept, not dropped', () => expect(norm(['Kiwi'])).toEqual(['kiwi']))
})

describe('allergens', () => {
  test('a label blocks', () => {
    const r = check(dish({ name: 'Bhel Puri', allergens: ['peanut'] }), rules('veg', 'groundnut'))
    expect(r.ok).toBe(false)
    expect(r.why[0]).toMatchObject({ code: 'ALLERGEN_BLOCK', word: 'peanut' })
  })
  test('the name blocks even when the label is empty', () => {
    expect(check(dish({ name: 'Peanut Chutney Dosa' }), rules('veg', 'peanut')).ok).toBe(false)
    expect(check(dish({ name: 'Fish Fry', veg: 'nonveg' }), rules('nonveg', 'fish')).ok).toBe(false)
    expect(check(dish({ name: 'Kiwi Lassi' }), rules('veg', 'kiwi')).ok).toBe(false)
  })
  test.each([
    ['Eggless Cake', 'egg'],
    ['Doughnut', 'nuts'],
    ['Nutmeg Rice', 'nuts'],
    ['Coconut Rice', 'nuts'],
    ['Butternut Soup', 'dairy'],
    ['Eggplant Curry', 'egg'],
    ['Coconut Milk Stew', 'dairy'],
    ['Peanut Butter Toast', 'dairy'],
  ])('%s is not blocked for %s', (name, w) => expect(check(dish({ name }), rules('veg', w)).ok).toBe(true))
  test('unknown allergens are unsafe only for people who avoid something', () => {
    const d = dish({ allergens: null })
    expect(check(d, rules('veg', 'soy')).why[0]?.code).toBe('UNKNOWN_ALLERGENS')
    expect(check(d, rules('veg')).ok).toBe(true)
  })
  test('every reason is listed, not only the first', () => {
    const r = check(
      dish({ name: 'Kung Pao Chicken', veg: 'nonveg', allergens: ['peanut', 'soy'] }),
      rules('veg', 'peanut', 'soy'),
    )
    expect(r.why.map((w) => w.word).sort()).toEqual(['peanut', 'soy', 'veg'])
  })
})

describe('diet', () => {
  const V = dish({}),
    J = dish({ jain: true }),
    E = dish({ veg: 'egg' }),
    N = dish({ veg: 'nonveg' })
  test.each<[Diet, boolean[]]>([
    ['nonveg', [true, true, true, true]],
    ['eggetarian', [true, true, true, false]],
    ['veg', [true, true, false, false]],
    ['jain', [false, true, false, false]],
  ])('%s', (d, want) => expect([V, J, E, N].map((x) => check(x, rules(d)).ok)).toEqual(want))
  test('a veg label does not hide egg or meat', () => {
    expect(check(dish({ name: 'Veg Roll', allergens: ['egg'] }), rules('veg')).ok).toBe(false)
    expect(check(dish({ name: 'Chicken Roll' }), rules('veg')).ok).toBe(false)
    expect(check(dish({ name: 'Egg Curry' }), rules('jain')).ok).toBe(false)
  })
})

describe('rules only get stricter', () => {
  test('diet moves one way', () => {
    expect(tighten(rules('veg'), { diet: 'nonveg' }).diet).toBe('veg')
    expect(tighten(rules('nonveg'), { diet: 'jain' }).diet).toBe('jain')
  })
  test('allergens are added, never removed', () => {
    expect(tighten(rules('veg', 'peanut'), { avoid: [] }).avoid).toEqual(['peanut'])
    expect(tighten(rules('veg', 'peanut'), { avoid: ['milk'] }).avoid).toEqual(['dairy', 'peanut'])
  })
  test('a word the data never labels cannot be promised', () => {
    expect(unsure(rules('veg', 'sesame', 'peanut'))).toEqual(['sesame'])
  })
})

test('over the whole menu, nothing unsafe ever passes', () => {
  const labels = ['dairy', 'gluten', 'soy', 'peanut', 'tree_nut', 'egg', 'shellfish']
  fc.assert(
    fc.property(fc.constantFrom(...all), fc.constantFrom(...DIETS), fc.subarray(labels), (d, diet, avoid) => {
      // a second, separate way to say what safe means
      const bad = avoid.some((a) => d.allergens?.includes(a))
      const fits = {
        nonveg: true,
        eggetarian: d.veg !== 'nonveg',
        veg: d.veg === 'veg',
        jain: d.jain && d.veg === 'veg',
      }[diet]
      return check(d, { diet, avoid }).ok === (!bad && fits)
    }),
    { numRuns: 5000 },
  )
})
