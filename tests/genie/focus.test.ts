import { expect, test } from 'vitest'
import { prompt } from '@/genie/prompt'
import type { Session } from '@/genie/session'

const s = { u: { city: 'Pune', diet: 'veg', allergens: [] }, rules: { diet: 'veg', avoid: [] }, offered: [] }

test('Genie is told to keep to food', () => {
  expect(prompt(s as unknown as Session, null, [])).toContain('Only food and orders')
})
