import { describe, expect, test } from 'vitest'
import { decide } from '@/core/decide'
import { ideas, slotAt } from '@/core/mood'

const empty = { cart: 0, offered: 0, usuals: 0, asked: false }

describe('ask or act', () => {
  test.each([
    'something nice',
    "I'm hungry",
    'order food',
    'kuch khana hai',
    'surprise me',
    'bhookh lagi hai',
    'bhook lagi hai',
    'lunch please',
    'make it two',
    'swap it',
    'the second one',
    'usual please',
  ])('asks: %s', (s) => expect(decide(s, empty)).toBe('ask'))
  test.each([
    'order something spicy under 300 that arrives in 30 minutes, no peanuts, I am vegetarian',
    'get me a light jain lunch',
    'I want prawn curry',
    'order 10 paneer biryanis for the office',
    'order from Spice House 7, whatever they recommend',
    'a vegetarian dinner without dairy under 350',
    'chicken biryani for two',
    'jain food, gluten free',
    'chinese food, I am allergic to soy',
    'egg fried rice please',
    'a dessert under 150',
    'pizza',
    'kuch teekha chahiye',
    'where is my order',
    'cancel my order',
    'under 200',
    'show me my cart',
  ])('acts: %s', (s) => expect(decide(s, empty)).toBe('act'))
  test('"make it two" acts once there is something to double', () => {
    expect(decide('make it two', { ...empty, cart: 1 })).toBe('act')
    expect(decide('the second one', { ...empty, offered: 3 })).toBe('act')
  })
  test('one usual acts, two usuals ask', () => {
    expect(decide('my usual', { ...empty, usuals: 1 })).toBe('act')
    expect(decide('my usual', { ...empty, usuals: 2 })).toBe('ask')
  })
  test('never two questions in a row', () => expect(decide('something nice', { ...empty, asked: true })).toBe('act'))
  test('small talk is just talk', () =>
    expect(['hi', 'Hello!', 'thank you', 'namaste'].map((s) => decide(s, empty))).toEqual([
      'talk',
      'talk',
      'talk',
      'talk',
    ]))
})

describe('time and weather', () => {
  const ist = (h: number) => new Date(`2026-12-27T${String(h).padStart(2, '0')}:30:00+05:30`)
  test('the slot is India time', () =>
    expect([7, 12, 16, 20, 23, 2].map((h) => slotAt(ist(h)))).toEqual([
      'breakfast',
      'lunch',
      'snacks',
      'dinner',
      'late',
      'late',
    ]))
  test('rain and heat change the ideas, and there is always one', () => {
    expect(ideas('snacks', { temp: 24, rain: true })[0]?.why).toMatch(/rain/i)
    expect(ideas('lunch', { temp: 38, rain: false })[0]?.why).toMatch(/hot/i)
    for (const s of ['breakfast', 'lunch', 'snacks', 'dinner', 'late'] as const)
      expect(ideas(s, null).length).toBeGreaterThan(2)
  })
})
