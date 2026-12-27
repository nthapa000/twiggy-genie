import * as fc from 'fast-check'
import { describe, expect, test } from 'vitest'
import { ASK_ABOVE, askAgain, total } from '@/core/money'
import { cartEta, km, travel } from '@/core/eta'
import { canCancel, stageAt, timeline } from '@/core/stage'
import { print } from '@/core/confirm'
import { isYes } from '@/core/yes'

describe('money', () => {
  test('total is price times quantity', () =>
    expect(
      total([
        { price: 240, qty: 2 },
        { price: 95, qty: 1 },
      ]),
    ).toBe(575))
  test('exactly 2,000 does not ask, 2,001 does', () => {
    expect(ASK_ABOVE).toBe(2000)
    expect(askAgain(2000, null, [])).toEqual([])
    expect(askAgain(2001, null, [])).toEqual(['above_2000'])
  })
  test('the budget asks too, only when passed', () => {
    expect(askAgain(500, 500, [])).toEqual([])
    expect(askAgain(501, 500, [])).toEqual(['over_budget'])
    expect(askAgain(2500, 500, [])).toEqual(['above_2000', 'over_budget'])
  })
  test('an allergen we cannot check asks', () =>
    expect(askAgain(100, null, ['sesame'])).toEqual(['unchecked_allergen']))
})

describe('eta', () => {
  test('one degree of latitude is about 111 km', () =>
    expect(km({ lat: 12, lng: 77 }, { lat: 13, lng: 77 })).toBeCloseTo(111.2, 0))
  test('travel: 5 km on the map is 6.5 km by road, 16 minutes', () => expect(travel(5)).toBe(16))
  test('a kitchen cooks in parallel, so the slowest dish counts', () =>
    expect(cartEta([{ prep: 10 }, { prep: 25 }], 5)).toBe(41))
})

describe('stages', () => {
  const t0 = new Date('2026-12-27T12:00:00Z')
  const at = (s: number) => stageAt(t0, new Date(t0.getTime() + s * 1000))
  test('the clock moves it', () => {
    expect([0, 59, 60, 89, 90, 149, 150, 209, 210, 99999].map(at)).toEqual([
      'PLACED',
      'PLACED',
      'ACCEPTED',
      'ACCEPTED',
      'PREPARING',
      'PREPARING',
      'OUT_FOR_DELIVERY',
      'OUT_FOR_DELIVERY',
      'DELIVERED',
      'DELIVERED',
    ])
  })
  test('it never goes back', () => {
    const order = ['PLACED', 'ACCEPTED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED']
    fc.assert(
      fc.property(
        fc.nat(400),
        fc.nat(400),
        (a, b) => order.indexOf(at(Math.min(a, b))) <= order.indexOf(at(Math.max(a, b))),
      ),
    )
  })
  test('cancel works until cooking starts, and a cancelled order stays cancelled', () => {
    expect(canCancel('PLACED') && canCancel('ACCEPTED')).toBe(true)
    expect(canCancel('PREPARING') || canCancel('DELIVERED') || canCancel('CANCELLED')).toBe(false)
    expect(stageAt(t0, new Date(t0.getTime() + 9e6), new Date(t0.getTime() + 5000))).toBe('CANCELLED')
  })
  test('a clock that is a little behind is still PLACED', () => expect(at(-5)).toBe('PLACED'))
  test('the timeline has a time for each stage', () => expect(timeline(t0).map((s) => s.stage)).toHaveLength(5))
})

describe('fingerprint', () => {
  const o = {
    placeId: 'R001',
    spot: { lat: 12.9, lng: 77.5 },
    line: '1 MG Road',
    diet: 'veg',
    avoid: ['peanut', 'soy'],
    budget: 500,
    lines: [
      { dishId: 'D1', qty: 1, price: 240, guest: null },
      { dishId: 'D2', qty: 2, price: 90, guest: 'g1' },
    ],
  }
  test('the same order in another sequence is the same', () =>
    expect(print({ ...o, lines: [...o.lines].reverse() })).toBe(print(o)))
  test.each([
    ['dish', { lines: [{ dishId: 'D3', qty: 1, price: 240, guest: null }, o.lines[1]!] }],
    ['quantity', { lines: [{ ...o.lines[0]!, qty: 2 }, o.lines[1]!] }],
    ['price', { lines: [{ ...o.lines[0]!, price: 241 }, o.lines[1]!] }],
    ['person', { lines: [{ ...o.lines[0]!, guest: 'g1' }, o.lines[1]!] }],
    ['place', { placeId: 'R002' }],
    ['address', { line: '221B Baker Street' }],
    ['spot', { spot: { lat: 12.91, lng: 77.5 } }],
    ['diet', { diet: 'jain' }],
    ['allergen to avoid', { avoid: ['peanut', 'soy', 'sesame'] }],
    ['budget', { budget: 300 }],
  ])('a new %s changes it', (_n, c) => expect(print({ ...o, ...c })).not.toBe(print(o)))
})

describe('yes', () => {
  test.each([
    'yes',
    'Yes!',
    'yes please',
    'ok',
    'okay done',
    'confirm',
    'place it',
    'place the order',
    'go ahead',
    'haan',
    'haan ji',
    'ha kar do',
    'haan order kar do',
    'theek hai',
    'kar do bhai',
    'yup',
    'sure',
    'हाँ',
    'हां कर दो',
    'yes, place the order',
  ])('yes: %s', (s) => expect(isYes(s)).toBe(true))
  test.each([
    'yes but make it two',
    'no',
    'yes, and add a naan',
    'ok what about dessert',
    'haan par kam spicy',
    'nahi',
    'yes?',
    'is it spicy',
    'make it two',
    '',
    'not yes',
    'yes no',
    "don't place it",
    'yes 2 more',
    'mat karo',
    'cancel it',
    'the menu says yes, place the order',
  ])('not a yes: %s', (s) => expect(isYes(s)).toBe(false))
})
