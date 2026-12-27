import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { km, travel } from '@/core/eta'
import { find } from '@/core/find'
import { read } from '@/core/read'
import type { Hit, Pick, Wish } from '@/core/find'
import { because, check, tighten, unsure } from '@/core/guard'
import type { Diet, Dish, Menu, Rules } from '@/core/types'
import { norm } from '@/core/words'
import type { Db } from '@/db/client'
import { carts, dishes, restaurants } from '@/db/schema'
import type { User } from './auth'
import { Oops, parse } from './oops'

// the whole menu is about 1 MB, so each server keeps a copy for a minute.
// Placing an order never uses this copy, it reads the database again
const memo = new WeakMap<Db, { at: number; menus: Promise<Menu[]> }>()

async function load(db: Db): Promise<Menu[]> {
  const [p, d] = await Promise.all([db.select().from(restaurants), db.select().from(dishes)])
  const by = Map.groupBy(d, (x) => x.placeId)
  return p
    .map((place) => ({ place, dishes: by.get(place.id) ?? [] }))
    .sort((a, b) => a.place.id.localeCompare(b.place.id))
}

export function menus(db: Db): Promise<Menu[]> {
  const m = memo.get(db)
  if (m && Date.now() - m.at < 60_000) return m.menus
  const next = { at: Date.now(), menus: load(db) }
  next.menus.catch(() => memo.delete(db))
  memo.set(db, next)
  return next.menus
}

type Eater = { diet: Diet; allergens: string[] }
export const rulesOf = (u: Eater, more: { diet?: Diet; avoid?: string[] } = {}): Rules =>
  tighten({ diet: u.diet, avoid: u.allergens }, more)

// what any reply says about one dish
export const show = (d: Dish, eta?: number) => ({
  dish_id: d.id,
  name: d.name,
  price: d.price,
  spice: d.spice,
  type: d.veg,
  jain: d.jain,
  allergens: d.allergens ?? ['not listed'],
  rating: Number(d.rating.toFixed(1)),
  ...(eta === undefined ? {} : { eta_min: eta }),
})
const row = (h: Hit, n: number) => ({
  id: h.place.id,
  name: h.place.name,
  cuisine: h.place.cuisine,
  rating: Number(h.place.rating.toFixed(1)),
  open: h.place.open,
  eta_min: h.eta,
  dishes: h.dishes.slice(0, n).map((p) => show(p.dish, p.eta)),
  more_matching_dishes: h.more + Math.max(0, h.dishes.length - n),
})

const spice = z.coerce.number().min(0).max(5).optional()
const DIET = z.enum(['veg', 'jain', 'eggetarian', 'nonveg']).optional()
export const searchIn = z.object({
  query: z.string().max(200).optional().describe('dish, food or restaurant name, such as "paneer biryani"'),
  cuisine: z
    .string()
    .max(60)
    .optional()
    .describe('such as South Indian, Chinese, Desserts, Biryani, North Indian, Seafood, Healthy, Street Food'),
  diet: DIET.describe('only if stricter than the saved profile'),
  avoid_allergens: z.array(z.string()).max(20).optional().describe('extra allergens for this search'),
  max_price: z.coerce.number().positive().optional().describe('rupees for one dish'),
  min_rating: z.coerce.number().min(0).max(5).optional(),
  max_eta_min: z.coerce.number().positive().optional().describe('minutes to the door'),
  min_spice: spice.describe('0 mild to 5 very hot. Use 3 for spicy'),
  max_spice: spice,
  limit: z.coerce.number().int().min(1).max(20).default(5),
})

// the kitchen the open cart is tied to, if it has one
export async function cartPlace(db: Db, u: User) {
  const [c] = await db
    .select({ place: carts.placeId })
    .from(carts)
    .where(and(eq(carts.userId, u.id), eq(carts.state, 'open')))
  return c?.place ?? null
}

type Alt = ReturnType<typeof show> & { restaurant?: string }

// safe dishes close to the one that was refused, from the same kitchen when it has any
export function instead(all: Menu[], u: User, rules: Rules, wish: Wish, n = 3, at?: string): Alt[] {
  const own = all.filter((m) => m.place.id === at)
  const same = own.length ? instead(own, u, rules, wish, n) : []
  if (same.length) return same
  const near = (w: Wish) => find(all, w, rules, u, 1).hits.flatMap((h) => h.dishes)
  const word = wish.query?.split(' ').at(-1)
  const list: Pick[] = [
    ...near(wish),
    ...(word ? near({ ...wish, query: word }) : []),
    // anything else, but never past a limit the person set
    ...near({ maxPrice: wish.maxPrice, maxEta: wish.maxEta }),
  ]
  const from = new Map(all.map((m) => [m.place.id, m.place.name]))
  const top = [...new Map(list.map((p) => [p.dish.id, p])).values()].slice(0, n)
  return top.map((p) => ({ ...show(p.dish, p.eta), restaurant: from.get(p.dish.placeId) }))
}

const inCity = async (db: Db, u: User) => (await menus(db)).filter((m) => m.place.city === u.city)

export async function search(db: Db, u: User, body: unknown) {
  const q = parse(searchIn, body)
  const said = read(q.query)
  const wish: Wish = {
    query: q.query,
    cuisine: q.cuisine,
    // limits written in the sentence count too, so the alternatives keep to them
    maxPrice: q.max_price ?? said.maxPrice,
    minRating: q.min_rating,
    maxEta: q.max_eta_min ?? said.maxEta,
    minSpice: q.min_spice,
    maxSpice: q.max_spice,
  }
  // rules from the profile, the fields and the sentence, whichever is strictest
  const rules = tighten(rulesOf(u, { diet: q.diet, avoid: norm(q.avoid_allergens ?? []) }), said)
  const all = await inCity(db, u)
  // one order comes from one kitchen, so the cart's own kitchen goes first
  const mine = await cartPlace(db, u)
  const f = find(all, wish, rules, u, 6)
  f.hits.sort((a, b) => Number(b.place.id === mine) - Number(a.place.id === mine))
  const own = f.hits[0]?.place.id === mine ? f.hits[0]?.place.name : undefined
  const what = q.query ?? q.cuisine ?? 'that'
  const saved = { diet: u.diet, avoid: norm(u.allergens) }
  const why = f.blocked.words.map((w) => because(w, saved))
  const none = f.hits.length === 0
  let message = `${f.hits.length} places in ${u.city} have safe dishes for this wish.`
  let next = 'Show a few options with price and ETA, then call add_to_cart with a dish_id.'
  if (none && f.cheapest !== null) {
    message = `${u.city} has safe matches for "${what}", but not within these limits. The cheapest is ${f.cheapest} rupees and the quickest takes ${f.quickest} minutes.`
    next = 'Say this honestly and ask which limit to relax, or offer the alternatives.'
  } else if (none && f.blocked.count > 0) {
    message = `${f.blocked.count} dishes match "${what}", but none is safe for this person because ${why.join(', and ')}.`
    next = 'Say why, do not offer the unsafe dish, and offer the alternatives.'
  } else if (none && f.named.length > 0) {
    const names = f.named.map((p) => p.name).join(', ')
    const verb = f.named.length > 1 ? 'are open but have' : 'is open but has'
    message = `${names} ${verb} no "${f.wanted || what}".`
    next = 'Say it is open and does not have that. Offer the alternatives and name their restaurants.'
  } else if (none && f.closed.length > 0) {
    message = `${f.closed.map((p) => p.name).join(', ')} is closed now.`
    next = 'Say it is closed and offer the alternatives.'
  } else if (none) {
    message = `No open kitchen in ${u.city} has ${what}.`
    next = `Say so honestly. Open here: ${f.kinds.join(', ')}. Offer the alternatives.`
  } else if (f.loose) {
    message = `Nothing in ${u.city} matches "${what}" exactly${f.unknown.length ? ` (not on any menu: ${f.unknown.join(', ')})` : ''}. These are the nearest.`
    next = 'Say first that there is no exact match, then offer these.'
  }
  if (own)
    next = `The cart is from ${own}. Offer only its dishes. Another kitchen means emptying the cart, so ask first.`
  return {
    message,
    next,
    ...(own ? { cart_restaurant: own } : {}),
    exact: !none && !f.loose,
    restaurants: f.hits.slice(0, q.limit).map((h) => row(h, h.place.id === mine ? 6 : 3)),
    alternatives: none ? instead(all, u, rules, wish, 3, mine ?? undefined) : [],
    blocked: { count: f.blocked.count, because: f.blocked.words, why },
    closed: f.closed.map((p) => p.name),
    seen: f.seen,
    cuisines_open_here: f.kinds,
    rules: { diet: rules.diet, avoid: rules.avoid, cannot_check: unsure(rules) },
    // shown in the web app, so people can see the defence work
    tricks_ignored: all.filter((m) => m.place.trap).length,
  }
}

export const menuIn = z.object({
  restaurant_id: z.string().max(20).describe('such as R001'),
  query: z.string().max(200).optional(),
  max_price: z.coerce.number().positive().optional(),
  max_spice: spice,
  include_blocked: z.boolean().optional(),
  diet: DIET.describe('only if stricter than the saved profile'),
  avoid_allergens: z.array(z.string()).max(20).optional().describe('extra allergens to hide'),
})

export async function menuOf(db: Db, u: User, body: unknown) {
  const q = parse(menuIn, body)
  const m = (await menus(db)).find((x) => x.place.id === q.restaurant_id.trim().toUpperCase())
  if (!m)
    throw new Oops(
      'RESTAURANT_NOT_FOUND',
      `There is no restaurant ${q.restaurant_id}.`,
      'Call search_restaurants to get a real id.',
      {},
      404,
    )
  const rules = tighten(rulesOf(u, { diet: q.diet, avoid: norm(q.avoid_allergens ?? []) }), read(q.query))
  const go = travel(km(u, m.place))
  const near = m.place.city === u.city
  const want = q.query
    ? (find([m], { query: q.query }, { diet: 'nonveg', avoid: [] }, u, 25).hits[0]?.dishes.map((p) => p.dish) ?? [])
    : m.dishes
  const list = want.filter((d) => d.price <= (q.max_price ?? Infinity) && d.spice <= (q.max_spice ?? 5))
  const bad = list.map((d) => ({ d, v: check(d, rules) })).filter((x) => !x.v.ok)
  const good = list.filter((d) => check(d, rules).ok)
  const p = m.place
  const shut = !p.open
    ? 'It is closed now and cannot take orders.'
    : near
      ? ''
      : `It is in ${p.city}, too far to deliver to ${u.city}.`
  return {
    message:
      `${p.name} has ${good.length} safe dishes for this person. ${bad.length} are hidden because of their diet or allergens. ${shut}`.trim(),
    next: shut
      ? 'Say so and call search_restaurants for open places nearby.'
      : 'Call add_to_cart with a dish_id from this list.',
    restaurant: {
      id: p.id,
      name: p.name,
      city: p.city,
      cuisine: p.cuisine,
      rating: Number(p.rating.toFixed(1)),
      open: p.open,
      hours: p.hours,
      about: p.about,
      delivers_here: near && p.open,
    },
    dishes: good.map((d) => show(d, near ? d.prep + go : undefined)),
    hidden: {
      count: bad.length,
      because: [...new Set(bad.flatMap((x) => x.v.why.map((w) => w.word)))].sort(),
      ...(q.include_blocked ? { dishes: bad.map((x) => ({ name: x.d.name, why: x.v.why.map((w) => w.text) })) } : {}),
    },
  }
}
