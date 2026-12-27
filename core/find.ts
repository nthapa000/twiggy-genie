import { km, travel } from './eta'
import { check } from './guard'
import type { Dish, Menu, Place, Rules, Spot } from './types'
import { split } from './words'

export type Wish = {
  query?: string
  cuisine?: string
  maxPrice?: number
  minRating?: number
  maxEta?: number
  minSpice?: number
  maxSpice?: number
}
export type Pick = { dish: Dish; eta: number }
export type Hit = { place: Place; eta: number; dishes: Pick[]; more: number }
export type Found = {
  hits: Hit[]
  // true when nothing matched every word, so these are the nearest
  loose: boolean
  seen: { places: number; open: number; safe: number }
  // dishes that matched the wish but are not safe for this person
  blocked: { count: number; words: string[] }
  closed: Place[]
  // what is open in this city, so nobody has to guess
  kinds: string[]
}

// words that say nothing about the dish itself
const STOP = new Set(
  split(
    'a an the some something any food dish meal item for me my us i want need get give order please with and or of in at from to lunch dinner breakfast snack nice good best tasty light veg vegetarian nonveg jain eggetarian spicy hot mild restaurant place kuch khana chahiye office home team family friend people person two three four five six ten',
  ),
)
const SAME: Record<string, string> = {
  sweet: 'dessert',
  mithai: 'dessert',
  biriyani: 'biryani',
  briyani: 'biryani',
  chaat: 'chaat',
}

// "biryani under 300 without nuts" -> the words that name food
export function terms(q = ''): string[] {
  const s = q
    .toLowerCase()
    .replace(
      /\b(under|below|within|max|upto|up to|less than)\s*(rs\.?|₹|inr)?\s*\d+\s*(rs|rupees|minutes?|mins?)?/g,
      ' ',
    )
    .replace(/\b(without|no|not)\s+\w+|\w+[- ]free\b/g, ' ')
  return split(s).filter((w) => !STOP.has(w))
}

// how much of the wish a dish covers, 0 to 1
export function fit(want: string[], d: Dish, p: Place): number {
  if (want.length === 0) return 1
  const has = new Set([...split(d.name), ...split(p.cuisine)])
  return want.filter((w) => has.has(w) || has.has(SAME[w] ?? w)).length / want.length
}

// "dosa junction 7" names a place. Its words are taken out of the wish
function byName(want: string[], p: Place): string[] | null {
  const n = split(p.name)
  if (n.every((w) => want.includes(w))) return want.filter((w) => !n.includes(w))
  return want.length > 1 && want.every((w) => n.includes(w)) ? [] : null
}

const score = (d: Dish, eta: number) => (d.rating / 5) * 0.5 + (1 - eta / 75) * 0.3 + (1 - d.price / 700) * 0.2

export function find(menus: Menu[], wish: Wish, rules: Rules, at: Spot, top = 3): Found {
  const want = terms(wish.query)
  const up = menus.filter((m) => m.place.open)
  const kind = split(wish.cuisine ?? '').filter((w) => !STOP.has(w))
  const named = menus.filter((m) => byName(want, m.place))
  const pool = (named.length > 0 ? named : menus).filter((m) => {
    const c = split(m.place.cuisine)
    return kind.every((w) => c.includes(SAME[w] ?? w))
  })
  const open = pool.filter((m) => m.place.open)

  // every open dish with how well it fits the words
  // words such as "office" that no menu uses are set aside, but then the match is not exact
  const known = new Set(up.flatMap((m) => [...split(m.place.cuisine), ...m.dishes.flatMap((d) => split(d.name))]))
  const food = (w: string[]) => w.filter((x) => !/^\d+$/.test(x))
  const some = (w: string[]) => w.filter((x) => known.has(x) || known.has(SAME[x] ?? x))
  let extra = false
  const rows = open.flatMap((m) => {
    const all = food(byName(want, m.place) ?? want)
    const left = some(all)
    extra ||= left.length < all.length
    // nothing on any menu is close to these words
    if (all.length > 0 && left.length === 0) return []
    const go = travel(km(at, m.place))
    return m.dishes.map((dish) => ({ place: m.place, dish, eta: dish.prep + go, f: fit(left, dish, m.place) }))
  })
  const best = Math.max(0, ...rows.map((r) => r.f))
  const loose = best < 1 || extra
  const near = best >= 0.5 ? rows.filter((r) => r.f === best) : []

  const words = new Set<string>()
  let count = 0
  const by = new Map<string, Hit>()
  for (const r of near) {
    const v = check(r.dish, rules)
    if (!v.ok) {
      count++
      v.why.forEach((w) => words.add(w.word))
      continue
    }
    if (r.dish.price > (wish.maxPrice ?? Infinity) || r.eta > (wish.maxEta ?? Infinity)) continue
    if (
      r.dish.rating < (wish.minRating ?? 0) ||
      r.dish.spice < (wish.minSpice ?? 0) ||
      r.dish.spice > (wish.maxSpice ?? 5)
    )
      continue
    const h = by.get(r.place.id) ?? { place: r.place, eta: Infinity, dishes: [], more: 0 }
    h.dishes.push({ dish: r.dish, eta: r.eta })
    h.eta = Math.min(h.eta, r.eta)
    by.set(r.place.id, h)
  }
  const rank = (p: Pick) => score(p.dish, p.eta)
  const hits = [...by.values()].map((h) => {
    const d = h.dishes.sort((a, b) => rank(b) - rank(a))
    return { ...h, dishes: d.slice(0, top), more: Math.max(0, d.length - top) }
  })
  const lead = (h: Hit) => (h.dishes[0] ? rank(h.dishes[0]) : 0) + h.place.rating / 10
  hits.sort((a, b) => lead(b) - lead(a))

  return {
    hits,
    loose: loose && near.length > 0,
    seen: {
      places: menus.length,
      open: up.length,
      safe: up.reduce((n, m) => n + m.dishes.filter((d) => check(d, rules).ok).length, 0),
    },
    blocked: { count, words: [...words].sort() },
    closed: named.filter((m) => !m.place.open).map((m) => m.place),
    kinds: [...new Set(up.map((m) => m.place.cuisine))].sort(),
  }
}
