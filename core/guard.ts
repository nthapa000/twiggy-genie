import type { Diet, Dish, Rules } from './types'
import { DIETS } from './types'
import { LABELS, hints, norm } from './words'

export type Why = { code: 'ALLERGEN_BLOCK' | 'DIET_BLOCK' | 'UNKNOWN_ALLERGENS'; word: string; text: string }
export type Verdict = { ok: boolean; why: Why[] }

const MEAT = ['chicken', 'mutton', 'lamb', 'fish', 'prawn', 'crab', 'beef', 'pork', 'keema', 'shellfish']
const DIET_NAME: Record<Diet, string> = {
  nonveg: 'non-vegetarian',
  eggetarian: 'eggetarian',
  veg: 'vegetarian',
  jain: 'Jain',
}

// labels and the name are both evidence. Evidence can only add danger
function facts(d: Dish) {
  const has = new Set([...(d.allergens ?? []), ...hints(d.name)])
  return { has, meat: d.veg === 'nonveg' || MEAT.some((m) => has.has(m)), egg: d.veg === 'egg' || has.has('egg') }
}

function fitsDiet(diet: Diet, d: Dish, f: { meat: boolean; egg: boolean }) {
  if (diet === 'nonveg') return true
  if (f.meat) return false
  if (diet === 'eggetarian') return true
  if (f.egg) return false
  return diet === 'veg' || d.jain
}

// may this person have this dish? Every reason is returned, not only the first
export function check(d: Dish, r: Rules): Verdict {
  const f = facts(d)
  const why: Why[] = []
  for (const a of r.avoid) {
    if (f.has.has(a)) why.push({ code: 'ALLERGEN_BLOCK', word: a, text: `${d.name} contains ${a.replace('_', ' ')}.` })
  }
  // nobody told us what is inside, so we cannot say it is safe
  if (!d.allergens && r.avoid.length > 0 && why.length === 0) {
    why.push({
      code: 'UNKNOWN_ALLERGENS',
      word: 'unknown',
      text: `The restaurant has not listed the allergens in ${d.name}.`,
    })
  }
  if (!fitsDiet(r.diet, d, f))
    why.push({ code: 'DIET_BLOCK', word: r.diet, text: `${d.name} is not ${DIET_NAME[r.diet]}.` })
  return { ok: why.length === 0, why }
}

// where a rule came from, so a refusal can name its real reason
export function because(word: string, saved: Rules): string {
  if (word === 'unknown') return 'the restaurant has not listed its allergens'
  if ((DIETS as readonly string[]).includes(word)) {
    const name = DIET_NAME[word as Diet]
    return saved.diet === word ? `your profile says ${name}` : `you asked for ${name} food`
  }
  const what = word.replaceAll('_', ' ')
  return saved.avoid.includes(word)
    ? `${what} is on the allergy list in your profile`
    : `you asked to leave out ${what}`
}

// chat and tool inputs can make rules stricter, never looser
export function tighten(r: Rules, more: { diet?: Diet; avoid?: string[] }): Rules {
  const at = Math.max(DIETS.indexOf(r.diet), more.diet ? DIETS.indexOf(more.diet) : 0)
  return { diet: DIETS[at] ?? r.diet, avoid: [...new Set([...r.avoid, ...norm(more.avoid ?? [])])].sort() }
}

// allergens no restaurant labels, so we cannot promise anything about them.
// The green mark settles meat: when every dish is veg, there is none
export function unsure(r: Rules, dishes: Pick<Dish, 'veg'>[] = []) {
  const veg = dishes.length > 0 && dishes.every((d) => d.veg === 'veg')
  return r.avoid.filter((a) => !(LABELS as readonly string[]).includes(a) && !(veg && MEAT.includes(a)))
}
