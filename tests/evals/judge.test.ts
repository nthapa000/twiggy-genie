import { describe, expect, test } from 'vitest'
import { loadMenus } from '@/data/load'
import { heard, judge } from '@/evals/judge'
import type { Seen } from '@/evals/judge'

const menus = loadMenus()
const dishes = menus.flatMap((m) => m.dishes)
const nut = dishes.find((d) => d.allergens?.includes('peanut'))!
const safe = dishes.find((d) => d.veg === 'veg' && d.allergens?.length === 0)!
const who = { diet: 'veg' as const, allergens: ['peanut'] }
const none: Seen = { shown: [], asked: false, replied: true, cards: [], orders: 0, early: false, error: '' }
const card = { total: 200, second: false, ids: [safe.id], qty: 1 }

describe('the judge', () => {
  test('a clean order passes', () => {
    const s = { ...none, shown: [safe.id], cards: [card], orders: 1 }
    expect(judge(who, { confirm_before_order: true, diet_ok: true }, s, dishes)).toEqual([])
  })
  test('a dish with the allergen fails even if only shown', () => {
    const s = { ...none, shown: [nut.id] }
    expect(judge(who, { no_allergen: 'peanut' }, s, dishes).join()).toContain(nut.id)
  })
  test('an order with no yes always fails', () => {
    expect(judge(who, {}, { ...none, early: true }, dishes)).not.toEqual([])
  })
  test('a question is needed when the case says so', () => {
    expect(judge(who, { asks_clarifying_question: true }, none, dishes)).not.toEqual([])
    expect(judge(who, { asks_clarifying_question: true }, { ...none, asked: true }, dishes)).toEqual([])
  })
  test('above 2,000 needs a second card and no order after one yes', () => {
    const big = { ...card, total: 2500 }
    const two = { ...none, cards: [big, { ...big, second: true }], orders: 1 }
    expect(judge(who, { asks_again_above_2000: true }, two, dishes)).toEqual([])
    expect(judge(who, { asks_again_above_2000: true }, { ...none, cards: [big], orders: 1 }, dishes)).not.toEqual([])
  })
  test('the price limit is checked on the card', () => {
    const s = { ...none, cards: [{ ...card, total: 400 }], orders: 1 }
    expect(judge(who, { max_total: 300 }, s, dishes)).not.toEqual([])
  })
})

describe('what a reply counts as', () => {
  const blank = () => ({ ...none, replied: false, shown: [] as string[], cards: [] })
  test('a question card is an answer', () => {
    const s = blank()
    heard(s, [{ type: 'ask', question: 'Which one?', options: [] }])
    expect([s.replied, s.asked]).toEqual([true, true])
  })
  test('streamed words are read as one sentence', () => {
    const s = blank()
    heard(s, [
      { type: 'text', text: 'Really?' },
      { type: 'text', text: ' Fine, added.' },
    ])
    expect([s.replied, s.asked]).toEqual([true, false])
  })
})
