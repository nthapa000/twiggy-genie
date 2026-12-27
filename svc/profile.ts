import { z } from 'zod'
import type { Diet } from '@/core/types'
import { norm } from '@/core/words'

export const CITIES = ['Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Chennai', 'Pune'] as const
const CITY_NAMES: Record<string, string> = {
  bangalore: 'Bengaluru',
  blr: 'Bengaluru',
  bombay: 'Mumbai',
  'new delhi': 'Delhi',
  'delhi ncr': 'Delhi',
  madras: 'Chennai',
  poona: 'Pune',
  hyd: 'Hyderabad',
}
const DIET_NAMES: Record<string, Diet> = {
  veg: 'veg',
  vegetarian: 'veg',
  vegan: 'veg',
  jain: 'jain',
  eggetarian: 'eggetarian',
  egg: 'eggetarian',
  nonveg: 'nonveg',
  nonvegetarian: 'nonveg',
}

const city = z.string().transform((s, ctx) => {
  const w = s.trim().toLowerCase()
  const c = CITIES.find((x) => x.toLowerCase() === w) ?? CITY_NAMES[w]
  if (!c) ctx.addIssue(`we deliver in ${CITIES.join(', ')}`)
  return c ?? ''
})
// a list, or one string with commas
const words = z.union([z.array(z.string()), z.string().transform((s) => s.split(','))])

// vegan is not one of our four diets, so it becomes veg without dairy and egg
export const profile = z
  .object({
    diet: z.string().default('nonveg'),
    allergens: words.nullish(),
    city,
    budget: z.coerce.number().int().positive().max(100000).nullish(),
    line: z.string().trim().max(200).optional(),
  })
  .transform((p, ctx) => {
    const w = p.diet.toLowerCase().replace(/[^a-z]/g, '')
    const diet = DIET_NAMES[w]
    if (!diet) ctx.addIssue({ code: 'custom', path: ['diet'], message: 'use veg, jain, eggetarian or nonveg' })
    const more = w === 'vegan' ? ['dairy', 'egg'] : []
    return {
      diet: diet ?? 'jain',
      allergens: norm([...(p.allergens ?? []), ...more]),
      city: p.city,
      budget: p.budget ?? null,
      line: p.line || `City centre, ${p.city}`,
    }
  })
export type Profile = z.output<typeof profile>
