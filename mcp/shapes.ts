import { z } from 'zod'
import { DIET_NAMES } from '@/svc/profile'

// other people's agents guess names. These are the guesses we accept
const SAME: Record<string, string> = {
  dishid: 'dish_id',
  itemid: 'dish_id',
  menuitemid: 'dish_id',
  restaurantid: 'restaurant_id',
  placeid: 'restaurant_id',
  orderid: 'order_id',
  confirmationid: 'confirmation_id',
  confirmid: 'confirmation_id',
  qty: 'quantity',
  count: 'quantity',
  maxprice: 'max_price',
  budget: 'max_price',
  maxeta: 'max_eta_min',
  maxetaminutes: 'max_eta_min',
  maxetamin: 'max_eta_min',
  maxdeliverytime: 'max_eta_min',
  minrating: 'min_rating',
  allergens: 'avoid_allergens',
  avoidallergens: 'avoid_allergens',
  excludeallergens: 'avoid_allergens',
  q: 'query',
  search: 'query',
  maxspice: 'max_spice',
  minspice: 'min_spice',
}

const bare = (k: string) => k.toLowerCase().replace(/[^a-z]/g, '')
const LISTS = new Set(['avoid_allergens'])
const NUMBERS = new Set(['max_price', 'max_eta_min', 'quantity', 'limit', 'min_rating', 'max_spice', 'min_spice'])
const FLAGS = new Set(['replace_cart', 'include_blocked'])

// one value written the way another agent might write it
function fix(k: string, x: unknown): unknown {
  if (typeof x === 'string') {
    if (LISTS.has(k)) return x.split(',')
    if (k === 'diet') return DIET_NAMES[bare(x)] ?? x
    if (FLAGS.has(k) && /^(true|false)$/i.test(x)) return x.toLowerCase() === 'true'
    // "₹300" and "Rs 300" are 300
    if (NUMBERS.has(k)) x = x.replace(/^\s*(?:₹|rs\.?|inr)\s*/i, '')
  }
  return k === 'limit' && Number(x) > 20 ? 20 : x
}

// camelCase, other spellings and null values become our names. A bare id works when the tool has one id
export function tidy(v: unknown, own: string[]): unknown {
  if (v === null || v === undefined) return {}
  if (typeof v !== 'object') return v
  const id = own.find((k) => k.endsWith('_id'))
  return Object.fromEntries(
    Object.entries(v)
      .filter(([, x]) => x !== null && x !== '')
      .map(([k, x]) => {
        const s = bare(k)
        const to = own.find((o) => bare(o) === s) ?? SAME[s] ?? (s === 'id' ? id : undefined)
        const name = to && own.includes(to) ? to : k
        return [name, fix(name, x)]
      }),
  )
}

// the published schema stays strict and clear. The check happens inside the tool, so a refusal has our shape
export function forgiving<S extends z.ZodObject>(s: S): S {
  const std = s['~standard']
  const own = Object.keys(s.shape)
  return Object.create(s, {
    '~standard': {
      value: { ...std, jsonSchema: std.jsonSchema, validate: (v: unknown) => ({ value: tidy(v, own) }) },
    },
  }) as S
}

const dish = z.object({
  dish_id: z.string(),
  name: z.string(),
  price: z.number().describe('rupees'),
  spice: z.number().describe('0 mild to 5 very hot'),
  type: z.string(),
  jain: z.boolean(),
  allergens: z.array(z.string()),
  rating: z.number(),
  eta_min: z.number().optional(),
  restaurant: z.string().optional().describe('set on alternatives, so each can be named'),
})

// every reply starts with these, so a stranger always knows where it stands
const reply = {
  ok: z.boolean(),
  code: z.string().optional().describe('why it was refused, only when ok is false'),
  message: z.string().optional(),
  next: z.string().optional().describe('what to do now'),
  alternatives: z.array(dish).optional().describe('safe dishes to offer instead'),
}
const cart = {
  restaurant: z.object({ id: z.string(), name: z.string() }).nullable().optional(),
  lines: z
    .array(
      z.object({
        dish_id: z.string(),
        name: z.string(),
        price: z.number(),
        quantity: z.number(),
        line_total: z.number(),
        type: z.enum(['veg', 'egg', 'nonveg']),
        spice: z.number(),
        problem: z.string().optional().describe('this dish now breaks a rule, so take it out'),
      }),
    )
    .optional(),
  total: z.number().optional().describe('rupees'),
  budget: z.number().nullable().optional(),
  over_budget: z.boolean().optional(),
  eta_min: z.number().optional(),
  rules: z.object({ diet: z.string(), avoid: z.array(z.string()) }).optional(),
}
const order = { order_id: z.string().optional(), status: z.string().optional() }
const hold = { confirmation_id: z.string().optional(), expires_at: z.string().optional() }

export const outs = {
  search: z.looseObject({
    ...reply,
    exact: z.boolean().optional().describe('false when these are only the nearest matches'),
    restaurants: z
      .array(
        z.object({
          id: z.string(),
          name: z.string(),
          cuisine: z.string(),
          rating: z.number(),
          open: z.boolean(),
          eta_min: z.number(),
          dishes: z.array(dish),
          more_matching_dishes: z.number(),
        }),
      )
      .optional(),
    blocked: z.object({ count: z.number(), because: z.array(z.string()), why: z.array(z.string()) }).optional(),
    closed: z.array(z.string()).optional(),
    cart_restaurant: z.string().optional().describe('the cart is from this place. Offer its dishes first'),
    cuisines_open_here: z.array(z.string()).optional(),
  }),
  menu: z.looseObject({
    ...reply,
    restaurant: z
      .looseObject({ id: z.string(), name: z.string(), open: z.boolean(), delivers_here: z.boolean() })
      .optional(),
    dishes: z.array(dish).optional(),
    hidden: z.looseObject({ count: z.number(), because: z.array(z.string()) }).optional(),
  }),
  cart: z.looseObject({ ...reply, ...cart }),
  preview: z.looseObject({
    ...reply,
    ...cart,
    ...hold,
    deliver_to: z.string().optional(),
    checks: z.array(z.string()).optional(),
    second_yes_needed: z.boolean().optional(),
  }),
  place: z.looseObject({
    ...reply,
    ...order,
    ...hold,
    placed: z.boolean().optional(),
    reasons: z.array(z.string()).optional(),
    total: z.number().optional(),
    eta_min: z.number().optional(),
    restaurant: z.string().optional(),
  }),
  track: z.looseObject({
    ...reply,
    ...order,
    restaurant: z.string().optional(),
    total: z.number().optional(),
    eta_min: z.number().optional(),
    can_cancel: z.boolean().optional(),
    left_min: z.number().optional().describe('minutes to the door, on the demo clock'),
    items: z.array(z.object({ name: z.string(), quantity: z.number(), price: z.number() })).optional(),
    timeline: z.array(z.object({ stage: z.string(), at: z.string(), done: z.boolean() })).optional(),
  }),
}
