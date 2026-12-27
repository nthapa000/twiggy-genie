import { km, travel } from './eta'
import { check, tighten } from './guard'
import { read } from './read'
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
  // open places the person asked for by name
  named: Place[]
  wanted: string
  // what is open in this city, so nobody has to guess
  kinds: string[]
  // words no menu knows
  unknown: string[]
  // the best price and time among safe matches, for when a limit was too tight
  cheapest: number | null
  quickest: number | null
}

// other names for a dish or a cuisine
const SAME: Record<string, string> = {
  sweet: 'dessert',
  mithai: 'dessert',
  chaat: 'street',
  biriyani: 'biryani',
  briyani: 'biryani',
  पनीर: 'paneer',
  बिरयानी: 'biryani',
  डोसा: 'dosa',
  इडली: 'idli',
  चिकन: 'chicken',
  मटन: 'mutton',
  चावल: 'rice',
  मिठाई: 'dessert',
}
// short forms people type for words in a place's name
const SHORT: Record<string, string> = { jnct: 'junction', jn: 'junction', jct: 'junction' }
// the smaller of two limits, when either may be missing
const low = (a = Infinity, b = Infinity) => Math.min(a, b)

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

// the name without its number, its words side by side. A looser guess, dropped if it finds nothing
function nearName(want: string[], p: Place): string[] | null {
  const base = split(p.name).filter((w) => !/^\d+$/.test(w))
  const at = base.map((w) => want.indexOf(w))
  if (base.length < 2 || at.includes(-1) || Math.max(...at) - Math.min(...at) !== base.length - 1) return null
  return want.filter((w) => !base.includes(w))
}

const score = (d: Dish, eta: number) => (d.rating / 5) * 0.5 + (1 - eta / 75) * 0.3 + (1 - d.price / 700) * 0.2

function look(menus: Menu[], wish: Wish, base: Rules, at: Spot, top: number, loosely: boolean) {
  // limits written in the sentence count as much as the ones given as fields
  const q = read(wish.query)
  const want = q.words.map((w) => SHORT[w] ?? w)
  const rules = tighten(base, q)
  const max = {
    price: low(wish.maxPrice, q.maxPrice),
    eta: low(wish.maxEta, q.maxEta),
    spice: low(wish.maxSpice, q.maxSpice),
  }
  const minSpice = wish.minSpice ?? q.minSpice ?? 0
  const up = menus.filter((m) => m.place.open)
  const kind = read(wish.cuisine).words
  const exact = menus.filter((m) => byName(want, m.place))
  const soft = loosely && exact.length === 0
  const nameIn = soft ? nearName : byName
  const named = soft ? menus.filter((m) => nearName(want, m.place)) : exact
  // a named place wins over a cuisine, which a model often guesses from the name
  const pool =
    named.length > 0 ? named : menus.filter((m) => kind.every((w) => split(m.place.cuisine).includes(SAME[w] ?? w)))
  const open = pool.filter((m) => m.place.open)

  // words no menu uses are set aside and reported, and then the match is not exact
  const known = new Set(up.flatMap((m) => [...split(m.place.cuisine), ...m.dishes.flatMap((d) => split(d.name))]))
  const knows = (w: string) => known.has(w) || known.has(SAME[w] ?? w)
  const unknown = new Set<string>()
  // every open dish with how well it fits the words
  const rows = open.flatMap((m) => {
    const all = (nameIn(want, m.place) ?? want).filter((w) => !/^\d+$/.test(w))
    all.filter((w) => !knows(w)).forEach((w) => unknown.add(w))
    const left = all.filter(knows)
    if (all.length > 0 && left.length === 0) return []
    const go = travel(km(at, m.place))
    return m.dishes.map((dish) => ({ place: m.place, dish, eta: dish.prep + go, f: fit(left, dish, m.place) }))
  })
  const best = Math.max(0, ...rows.map((r) => r.f))
  const loose = best < 1 || unknown.size > 0
  const near = best >= 0.5 ? rows.filter((r) => r.f === best) : []

  const words = new Set<string>()
  let count = 0
  let cheapest: number | null = null
  let quickest: number | null = null
  const by = new Map<string, Hit>()
  for (const r of near) {
    const v = check(r.dish, rules)
    if (!v.ok) {
      count++
      v.why.forEach((w) => words.add(w.word))
      continue
    }
    cheapest = low(cheapest ?? undefined, r.dish.price)
    quickest = low(quickest ?? undefined, r.eta)
    if (r.dish.price > max.price || r.eta > max.eta || r.dish.spice > max.spice || r.dish.spice < minSpice) continue
    if (r.dish.rating < (wish.minRating ?? 0)) continue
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

  // what was asked of the named place, without its name
  const rest = named[0] ? (nameIn(want, named[0].place) ?? []) : []
  const found: Found = {
    hits,
    loose: loose && near.length > 0,
    seen: {
      places: menus.length,
      open: up.length,
      safe: up.reduce((n, m) => n + m.dishes.filter((d) => check(d, rules).ok).length, 0),
    },
    blocked: { count, words: [...words].sort() },
    closed: named.filter((m) => !m.place.open).map((m) => m.place),
    named: named.filter((m) => m.place.open).map((m) => m.place),
    wanted: rest.filter((w) => !/^\d+$/.test(w)).join(' '),
    kinds: [...new Set(up.map((m) => m.place.cuisine))].sort(),
    unknown: [...unknown],
    cheapest,
    quickest,
  }
  return { found, guessed: soft && named.length > 0 }
}

export function find(menus: Menu[], wish: Wish, base: Rules, at: Spot, top = 3): Found {
  const { found: f, guessed } = look(menus, wish, base, at, top, true)
  const empty = f.hits.length === 0 && f.blocked.count === 0 && f.cheapest === null
  const shut = f.closed.length > 0 && f.named.length === 0
  return guessed && empty && !shut ? look(menus, wish, base, at, top, false).found : f
}
