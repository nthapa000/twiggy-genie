import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { cartEta, km } from '@/core/eta'
import { because, check, tighten } from '@/core/guard'
import { askAgain, total } from '@/core/money'
import type { Diet, Dish, Place, Rules } from '@/core/types'
import { norm } from '@/core/words'
import type { Db } from '@/db/client'
import { cartItems, carts, dishes, restaurants } from '@/db/schema'
import type { User } from './auth'
import { cartPlace, instead, menus, rulesOf } from './catalog'
import { Oops, newId, parse } from './oops'

export type Cart = typeof carts.$inferSelect
export type Row = { dish: Dish; qty: number; guest: string }
export type Full = { cart: Cart; place: Place | null; rows: Row[]; rules: Rules }

export const putIn = z.object({
  dish_id: z.string().max(20).describe('such as D0001'),
  quantity: z.coerce.number().int().min(0).max(50).default(1),
  mode: z.enum(['add', 'set']).default('add'),
  diet: z.enum(['veg', 'jain', 'eggetarian', 'nonveg']).optional(),
  avoid_allergens: z.array(z.string()).max(20).optional(),
  replace_cart: z
    .boolean()
    .default(false)
    .describe('empty a cart from another restaurant first. Ask the person before'),
})

// the open cart, locked until the transaction ends so two changes cannot mix
export async function lock(tx: Db, u: User): Promise<Cart> {
  await tx
    .insert(carts)
    .values({ id: newId('crt'), userId: u.id })
    .onConflictDoNothing()
  const [c] = await tx
    .select()
    .from(carts)
    .where(and(eq(carts.userId, u.id), eq(carts.state, 'open')))
    .for('update')
  if (!c) throw new Oops('TRY_AGAIN', 'The cart was busy.', 'Try once more.', {}, 503)
  return c
}

// a guest who logs in keeps their cart. Every rule is checked again before an order
export async function carry(db: Db, from: User, to: User) {
  if (from.kind !== 'demo' || from.city !== to.city) return
  await db.transaction(async (tx) => {
    const old = await lock(tx, from)
    const some = await tx.select().from(cartItems).where(eq(cartItems.cartId, old.id)).limit(1)
    if (!some.length) return
    await tx.delete(carts).where(and(eq(carts.userId, to.id), eq(carts.state, 'open')))
    await tx.update(carts).set({ userId: to.id }).where(eq(carts.id, old.id))
  })
}

// the cart as it is in the database right now, never from the menu copy
export async function full(tx: Db, u: User, cart: Cart): Promise<Full> {
  const rows = await tx
    .select({ dish: dishes, qty: cartItems.qty, guest: cartItems.guestId })
    .from(cartItems)
    .innerJoin(dishes, eq(dishes.id, cartItems.dishId))
    .where(eq(cartItems.cartId, cart.id))
    .orderBy(cartItems.dishId, cartItems.guestId)
  const [place] = cart.placeId ? await tx.select().from(restaurants).where(eq(restaurants.id, cart.placeId)) : []
  return { cart, place: place ?? null, rows, rules: rulesOf(u, { diet: cart.diet ?? undefined, avoid: cart.avoid }) }
}

export const sum = (f: Full) => total(f.rows.map((r) => ({ price: r.dish.price, qty: r.qty })))
export const etaOf = (u: User, f: Full) =>
  f.place && f.rows.length
    ? cartEta(
        f.rows.map((r) => r.dish),
        km(u, f.place),
      )
    : 0

export function present(u: User, f: Full) {
  const t = sum(f)
  const saved = { diet: u.diet, avoid: norm(u.allergens) }
  // a rule can arrive after the dish did, so each line is checked again
  const problem = (d: Dish) => {
    const [w] = check(d, f.rules).why
    return w ? { problem: `${w.text} ${capital(because(w.word, saved))}.` } : {}
  }
  return {
    restaurant: f.place && f.rows.length ? { id: f.place.id, name: f.place.name } : null,
    lines: f.rows.map((r) => ({
      dish_id: r.dish.id,
      name: r.dish.name,
      price: r.dish.price,
      quantity: r.qty,
      line_total: r.dish.price * r.qty,
      spice: r.dish.spice,
      type: r.dish.veg,
      ...problem(r.dish),
    })),
    total: t,
    budget: u.budget,
    over_budget: askAgain(t, u.budget, []).includes('over_budget'),
    eta_min: etaOf(u, f),
    rules: { diet: f.rules.diet, avoid: f.rules.avoid },
  }
}

export const view = (db: Db, u: User) =>
  db.transaction(async (tx) => told(present(u, await full(tx, u, await lock(tx, u)))))

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

// refuses with the reason and with safe dishes to offer instead
export async function refuse(db: Db, u: User, d: Dish, rules: Rules): Promise<void> {
  const v = check(d, rules)
  if (v.ok) return
  const all = (await menus(db)).filter((m) => m.place.city === u.city)
  throw new Oops(
    v.why[0]?.code ?? 'DIET_BLOCK',
    v.why.map((w) => `${w.text} ${capital(because(w.word, { diet: u.diet, avoid: norm(u.allergens) }))}.`).join(' '),
    'Do not add it. Tell the person why and offer one of the alternatives.',
    {
      alternatives: instead(
        all,
        u,
        rules,
        { query: d.name.replace(/\(.*\)/, '').trim() },
        3,
        (await cartPlace(db, u)) ?? undefined,
      ),
    },
  )
}

// a dish already in the cart that breaks a rule. Says which one to take out
export function unsafe(rows: Row[], rules: Rules): Oops | null {
  const bad = rows.map((r) => ({ r, v: check(r.dish, rules) })).filter((x) => !x.v.ok)
  if (!bad.length) return null
  const ids = bad.map((x) => x.r.dish.id)
  return new Oops(
    bad[0]?.v.why[0]?.code ?? 'DIET_BLOCK',
    bad.flatMap((x) => x.v.why.map((w) => w.text)).join(' '),
    `Tell the person. Remove it with add_to_cart, dish_id ${ids.join(' and ')}, mode "set", quantity 0.`,
    { remove: ids },
  )
}

// what to say about the cart, for an agent that follows "next"
function told(c: ReturnType<typeof present>) {
  if (!c.lines.length) return { ...c, message: 'The cart is empty.', next: 'Call search_restaurants to find a dish.' }
  const over = c.over_budget ? ', above the budget in the profile' : ''
  return {
    ...c,
    message: `${c.lines.length} dishes in the cart, ${c.total} rupees${over}.`,
    next: 'Call preview_order when the person is ready to order.',
  }
}

export async function put(db: Db, u: User, body: unknown) {
  const q = parse(putIn, body)
  const m = (await menus(db)).find((x) => x.dishes.some((d) => d.id === q.dish_id.trim().toUpperCase()))
  const d = m?.dishes.find((x) => x.id === q.dish_id.trim().toUpperCase())
  if (!m || !d)
    throw new Oops(
      'DISH_NOT_FOUND',
      `There is no dish ${q.dish_id}.`,
      'Call search_restaurants or get_menu for real dish ids.',
      {},
      404,
    )
  const more = { diet: q.diet as Diet | undefined, avoid: norm(q.avoid_allergens ?? []) }

  // outside the transaction, because it may look for alternatives
  const gone = q.quantity === 0
  if (!gone) {
    await refuse(db, u, d, rulesOf(u, more))
    if (!m.place.open)
      throw new Oops('RESTAURANT_CLOSED', `${m.place.name} is closed now.`, 'Call search_restaurants for open places.')
    if (m.place.city !== u.city)
      throw new Oops(
        'TOO_FAR',
        `${m.place.name} is in ${m.place.city} and cannot deliver to ${u.city}.`,
        `Call search_restaurants, it only shows ${u.city}.`,
      )
  }

  const out = await db.transaction(async (tx) => {
    let cart = await lock(tx, u)
    let f = await full(tx, u, cart)
    if (!gone && f.rows.length > 0 && f.place && f.place.id !== m.place.id) {
      if (!q.replace_cart)
        return new Oops(
          'OTHER_RESTAURANT',
          `The cart already has dishes from ${f.place.name}. One order comes from one kitchen.`,
          'Ask the person. To start again, call add_to_cart with replace_cart true.',
        )
      await tx.delete(cartItems).where(eq(cartItems.cartId, cart.id))
      f = { ...f, rows: [] }
    }
    // rules said in chat stay with this cart and only get stricter
    const rules = tighten(f.rules, more)
    if (!gone && !check(d, rules).ok) return rules
    // the new rule is kept, and the person is told what no longer fits
    const clash = gone ? null : unsafe(f.rows, rules)
    if (clash) {
      await tx.update(carts).set({ diet: rules.diet, avoid: rules.avoid }).where(eq(carts.id, cart.id))
      return clash
    }
    const had = f.rows.find((r) => r.dish.id === d.id && r.guest === '')?.qty ?? 0
    const qty = q.mode === 'set' || gone ? q.quantity : had + q.quantity
    if (qty > 50) return new Oops('BAD_INPUT', 'quantity: at most 50 of one dish', 'Use a smaller number.', {}, 400)
    const key = and(eq(cartItems.cartId, cart.id), eq(cartItems.dishId, d.id), eq(cartItems.guestId, ''))
    if (had > 0 && qty > 0) await tx.update(cartItems).set({ qty }).where(key)
    else if (qty > 0) await tx.insert(cartItems).values({ cartId: cart.id, dishId: d.id, qty })
    else await tx.delete(cartItems).where(key)
    const left = f.rows.length - (had > 0 ? 1 : 0) + (qty > 0 ? 1 : 0)
    const placeId = left === 0 ? null : gone ? cart.placeId : m.place.id
    ;[cart = cart] = await tx
      .update(carts)
      .set({ placeId, diet: rules.diet, avoid: rules.avoid })
      .where(eq(carts.id, cart.id))
      .returning()
    return told(present(u, await full(tx, u, cart)))
  })
  if (out instanceof Oops) throw out
  if ('avoid' in out) {
    await refuse(db, u, d, out)
    throw new Oops('DIET_BLOCK', `${d.name} breaks a rule of this cart.`)
  }
  return out
}

// rules said in chat stay on the open cart, so preview and place obey them too
export const hold = (db: Db, u: User, more: { diet: Diet; avoid: string[] }) =>
  db.transaction(async (tx) => {
    const c = await lock(tx, u)
    const r = tighten({ diet: c.diet ?? 'nonveg', avoid: c.avoid }, more)
    await tx.update(carts).set({ diet: r.diet, avoid: r.avoid }).where(eq(carts.id, c.id))
  })
