import { cartEta, km } from './eta'
import { fit } from './find'
import { check, tighten } from './guard'
import { read } from './read'
import type { Read } from './read'
import type { Dish, Menu, Place, Rules, Spot } from './types'

export type Guest = Rules & { id: string; cap: number | null; wish: string }
export type Plate = { guest: string; dish: Dish; taste: number }
export type Table = { place: Place; score: number; eta: number; plates: Plate[] }
export type Drop = { place: Place; guest: string | null; code: 'closed' | 'diet' | 'allergen' | 'cap' | 'mix' }

// the least happy person decides most, so nobody is left with plain rice
const LOW = 0.7
export const rate = (t: number[]) =>
  t.length ? LOW * Math.min(...t) + (1 - LOW) * (t.reduce((a, b) => a + b, 0) / t.length) : 0

// a guest with their wish already read. Limits inside the wish count as rules
type Eater = Guest & { want: Read }
function sit(g: Guest): Eater {
  const want = read(g.wish)
  const cap = Math.min(g.cap ?? Infinity, want.maxPrice ?? Infinity)
  return { ...g, ...tighten(g, want), cap: cap === Infinity ? null : cap, want }
}

const inCap = (d: Dish, g: Eater) => g.cap === null || d.price <= g.cap

// how much this person would enjoy the dish, 0 to 1
function taste(d: Dish, p: Place, g: Eater): number {
  const { words, minSpice = 0, maxSpice = 5 } = g.want
  const heat = d.spice >= minSpice && d.spice <= maxSpice ? 1 : 0.5
  const crave = heat * (words.length ? fit(words, d, p) : 0.5)
  return 0.5 * crave + 0.3 * (d.rating / 5) + 0.2 * (1 - d.price / (g.cap ?? 710))
}

// which one rule, if dropped, would have let them eat here
function reason(m: Menu, g: Eater): Drop['code'] {
  if (m.dishes.some((d) => check(d, g).ok)) return 'cap'
  if (m.dishes.some((d) => check(d, { ...g, diet: 'nonveg' }).ok && inCap(d, g))) return 'diet'
  if (m.dishes.some((d) => check(d, { ...g, avoid: [] }).ok && inCap(d, g))) return 'allergen'
  return 'mix'
}

// one restaurant that feeds everyone, best first, and why the others cannot
export function matchTable(
  menus: Menu[],
  guests: Guest[],
  at: Spot,
): { best: Table[]; dropped: Drop[]; hardest: string | null } {
  const best: Table[] = []
  const dropped: Drop[] = []
  if (guests.length === 0) return { best, dropped, hardest: null }
  const eaters = guests.map(sit)
  const room = new Map(guests.map((g) => [g.id, 0]))
  for (const m of menus) {
    if (!m.place.open) {
      dropped.push({ place: m.place, guest: null, code: 'closed' })
      continue
    }
    const plates: Plate[] = []
    let out: Eater | null = null
    for (const g of eaters) {
      const ok = m.dishes.filter((d) => check(d, g).ok && inCap(d, g))
      room.set(g.id, (room.get(g.id) ?? 0) + ok.length)
      const top = ok
        .map((dish) => ({ guest: g.id, dish, taste: taste(dish, m.place, g) }))
        .sort((a, b) => b.taste - a.taste)[0]
      if (top) plates.push(top)
      else out ??= g
    }
    if (out) dropped.push({ place: m.place, guest: out.id, code: reason(m, out) })
    else
      best.push({
        place: m.place,
        score: rate(plates.map((p) => p.taste)),
        eta: cartEta(
          plates.map((p) => p.dish),
          km(at, m.place),
        ),
        plates,
      })
  }
  best.sort((a, b) => b.score - a.score || a.eta - b.eta)
  // the person with the fewest safe dishes in the whole city
  const hardest = [...room].sort((a, b) => a[1] - b[1])[0]?.[0] ?? null
  return { best, dropped, hardest }
}
