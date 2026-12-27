import { describe, expect, test } from 'vitest'
import { because } from '@/core/guard'
import { minutesLeft } from '@/core/stage'

describe('why a dish is blocked', () => {
  const saved = { diet: 'veg' as const, avoid: ['chicken'] }
  test('says where the rule came from', () => {
    expect(because('chicken', saved)).toBe('chicken is on the allergy list in your profile')
    expect(because('soy', saved)).toBe('you asked to leave out soy')
    expect(because('veg', saved)).toBe('your profile says vegetarian')
    expect(because('jain', saved)).toBe('you asked for Jain food')
    expect(because('unknown', saved)).toBe('the restaurant has not listed its allergens')
  })
})

describe('minutes left', () => {
  const at = (s: number) => minutesLeft(new Date(0), new Date(s * 1000), 34)
  test('counts down on the demo clock and ends at zero', () => {
    expect(at(0)).toBe(34)
    expect(at(105)).toBe(17)
    expect(at(150)).toBe(10)
    expect(at(210)).toBe(0)
    expect(at(999)).toBe(0)
  })
})
