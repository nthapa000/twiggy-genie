import { describe, expect, test } from 'vitest'
import { tidy } from '@/core/tidy'
import { join } from '@/ui/join'
import type { Event } from '@/genie/events'

// seen live: "I only help with food and orders—what would you like to eat?"
describe('no dashes between words in a reply', () => {
  test('a long dash becomes a comma', () => {
    expect(tidy('orders—what')).toBe('orders, what')
    expect(tidy('orders — what')).toBe('orders, what')
    expect(tidy('orders -- what')).toBe('orders, what')
    expect(tidy('orders - what')).toBe('orders, what')
  })
  test('hyphenated words and ranges stay readable', () => {
    expect(tidy('non-veg and tree-nut')).toBe('non-veg and tree-nut')
    expect(tidy('30–40 minutes')).toBe('30 to 40 minutes')
  })
  test('a dash split across streamed pieces is still clean on screen', () => {
    let list: Event[] = []
    for (const p of ['orders ', '—', ' what']) list = join(list, { type: 'text', text: tidy(p) })
    expect(list).toEqual([{ type: 'text', text: 'orders, what' }])
  })
})
