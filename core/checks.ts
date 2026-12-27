import type { Rules } from './types'
import { LABELS } from './words'

// the lines on the order card: what was checked, and what nobody could check
export function checks(r: Rules, blind: string[]) {
  const listed = LABELS as readonly string[]
  return [
    r.diet === 'nonveg' ? 'No diet limit on this order' : `Every dish is ${r.diet}`,
    ...r.avoid.map((a) => {
      if (blind.includes(a)) return `Restaurants do not list ${a}, so it is not checked`
      return listed.includes(a) ? `No ${a.replace('_', ' ')} listed` : `Vegetarian, so no ${a}`
    }),
  ]
}
