import { and, desc, eq, gt, isNull } from 'drizzle-orm'
import { TTL_MIN, print } from '@/core/confirm'
import { unsure } from '@/core/guard'
import { askAgain } from '@/core/money'
import type { Ask } from '@/core/money'
import { canCancel, minutesLeft, stageAt, timeline } from '@/core/stage'
import type { Db } from '@/db/client'
import { carts, confirmations, orderItems, orders, restaurants, users } from '@/db/schema'
import type { User } from './auth'
import { etaOf, full, lock, present, sum, unsafe } from './cart'
import type { Full } from './cart'
import { Oops, newId } from './oops'

const WHY: Record<Ask, string> = {
  above_2000: 'the total is above 2,000 rupees',
  over_budget: 'the total is above the budget in the profile',
  unchecked_allergen: 'restaurants do not list one of the allergens to avoid',
}
const say = (r: Ask[]) => r.map((x) => WHY[x]).join(' and ')

// every rule once more, on fresh data from the database
async function sure(db: Db, u: User, f: Full) {
  if (!f.place || f.rows.length === 0) throw new Oops('CART_EMPTY', 'The cart is empty.', 'Add a dish first.')
  if (!f.place.open)
    throw new Oops('RESTAURANT_CLOSED', `${f.place.name} has just closed.`, 'Offer an open place with a similar dish.')
  if (f.place.city !== u.city)
    throw new Oops('TOO_FAR', `${f.place.name} cannot deliver to ${u.city}.`, 'Start again with a place in this city.')
  const clash = unsafe(f.rows, f.rules)
  if (clash) throw clash
  return f.place
}

const mark = (u: User, f: Full) =>
  print({
    placeId: f.place?.id ?? '',
    spot: { lat: u.lat, lng: u.lng },
    line: u.line,
    lines: f.rows.map((r) => ({ dishId: r.dish.id, qty: r.qty, price: r.dish.price, guest: r.guest })),
    diet: f.rules.diet,
    avoid: f.rules.avoid,
    budget: u.budget,
  })

async function ask(tx: Db, u: User, f: Full, step: number, now: Date) {
  const row = {
    id: newId('cnf'),
    userId: u.id,
    cartId: f.cart.id,
    print: mark(u, f),
    total: sum(f),
    step,
    expiresAt: new Date(now.getTime() + TTL_MIN * 60000),
  }
  await tx.insert(confirmations).values(row)
  return { confirmation_id: row.id, expires_at: row.expiresAt.toISOString() }
}

export async function preview(db: Db, u: User, now = new Date()) {
  const f = await db.transaction(async (tx) => full(tx, u, await lock(tx, u)))
  await sure(db, u, f)
  const why = askAgain(sum(f), u.budget, unsure(f.rules))
  const c = await ask(db, u, f, 1, now)
  return {
    ...c,
    ...present(u, f),
    deliver_to: u.line.endsWith(u.city) ? u.line : `${u.line}, ${u.city}`,
    checks: [
      f.rules.diet === 'nonveg' ? 'No diet limit on this order' : `Every dish is ${f.rules.diet}`,
      ...f.rules.avoid.map((a) =>
        unsure(f.rules).includes(a)
          ? `Restaurants do not list ${a}, so it is not checked`
          : `No ${a.replace('_', ' ')} listed`,
      ),
    ],
    second_yes_needed: why.length > 0,
    message: `Total ${sum(f)} rupees, about ${etaOf(u, f)} minutes.`,
    next: `Show this to the person and wait for a clear yes. Then call place_order with this confirmation_id.${why.length ? ` They must say yes twice, because ${say(why)}.` : ''}`,
  }
}

// tells apart the ways an id can be wrong
async function whyNot(db: Db, u: User, id: string): Promise<Oops> {
  const again = 'Call preview_order, show it to the person, and use the new id after they say yes.'
  const [c] = await db
    .select()
    .from(confirmations)
    .where(and(eq(confirmations.id, id), eq(confirmations.userId, u.id)))
  if (!c) return new Oops('CONFIRMATION_INVALID', 'This confirmation id does not exist.', again)
  if (!c.usedAt)
    return new Oops('CONFIRMATION_EXPIRED', `This confirmation id is older than ${TTL_MIN} minutes.`, again)
  const [o] = await db.select().from(orders).where(eq(orders.confirmationId, id))
  return new Oops(
    'CONFIRMATION_USED',
    o ? 'This order is already placed.' : 'This confirmation id was already used.',
    o ? 'Do not order again. Call track_order.' : again,
    o ? { order_id: o.id } : {},
  )
}

export type Placed = {
  // set only when nothing was ordered yet
  ok?: false
  code?: 'NEEDS_SECOND_YES'
  placed: boolean
  message: string
  next: string
  total: number
  reasons: Ask[]
  order_id?: string
  status?: string
  eta_min?: number
  restaurant?: string
  // only when a second yes is needed
  confirmation_id?: string
  expires_at?: string
}

export async function place(db: Db, caller: User, id: string, now = new Date()): Promise<Placed> {
  const out = await db.transaction(async (tx): Promise<Placed | null> => {
    // the profile as it is now, not as it was when the call arrived
    const [u = caller] = await tx.select().from(users).where(eq(users.id, caller.id))
    // one statement takes the id, so only one of many calls can win
    const [c] = await tx
      .update(confirmations)
      .set({ usedAt: now })
      .where(
        and(
          eq(confirmations.id, id),
          eq(confirmations.userId, u.id),
          isNull(confirmations.usedAt),
          gt(confirmations.expiresAt, now),
        ),
      )
      .returning()
    if (!c) return null
    const f = await full(tx, u, await lock(tx, u))
    if (f.cart.id !== c.cartId || mark(u, f) !== c.print)
      throw new Oops(
        'CART_CHANGED',
        'The order changed after the preview.',
        'Call preview_order again and show the new total to the person.',
      )
    // a refusal here rolls everything back
    const p = await sure(tx, u, f)
    const why = askAgain(c.total, u.budget, unsure(f.rules))
    if (why.length > 0 && c.step === 1) {
      const two = await ask(tx, u, f, 2, now)
      return {
        ok: false,
        code: 'NEEDS_SECOND_YES',
        placed: false,
        reasons: why,
        total: c.total,
        ...two,
        message: `Not placed yet, because ${say(why)}.`,
        next: 'Tell the person exactly this and ask again. Only after a second clear yes, call place_order with this new confirmation_id.',
      }
    }
    const o = {
      id: newId('ord'),
      userId: u.id,
      placeId: p.id,
      confirmationId: c.id,
      total: c.total,
      etaMin: etaOf(u, f),
      address: { line: u.line, city: u.city, lat: u.lat, lng: u.lng },
      placedAt: now,
    }
    await tx.insert(orders).values(o)
    await tx.insert(orderItems).values(
      f.rows.map((r) => ({
        orderId: o.id,
        dishId: r.dish.id,
        guestId: r.guest,
        name: r.dish.name,
        price: r.dish.price,
        qty: r.qty,
      })),
    )
    await tx.update(carts).set({ state: 'ordered' }).where(eq(carts.id, f.cart.id))
    return {
      placed: true,
      order_id: o.id,
      status: 'PLACED',
      total: o.total,
      eta_min: o.etaMin,
      restaurant: p.name,
      reasons: [],
      message: `Placed with ${p.name}. About ${o.etaMin} minutes.`,
      next: 'Tell the person. Call track_order for updates. It can be cancelled until cooking starts.',
    }
  })
  if (!out) throw await whyNot(db, caller, id)
  return out
}

const lost = () =>
  new Oops(
    'ORDER_NOT_FOUND',
    'There is no such order for this person.',
    'Call track_order without an id for the latest order.',
    {},
    404,
  )

async function mine(db: Db, u: User, id?: string) {
  const [r] = await db
    .select({ o: orders, name: restaurants.name })
    .from(orders)
    .innerJoin(restaurants, eq(restaurants.id, orders.placeId))
    .where(id ? and(eq(orders.id, id), eq(orders.userId, u.id)) : eq(orders.userId, u.id))
    .orderBy(desc(orders.placedAt))
    .limit(1)
  if (!r) throw lost()
  return r
}

export async function track(db: Db, u: User, id?: string, now = new Date()) {
  const { o, name } = await mine(db, u, id)
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, o.id))
  const status = stageAt(o.placedAt, now, o.cancelledAt)
  return {
    order_id: o.id,
    status,
    restaurant: name,
    total: o.total,
    eta_min: o.etaMin,
    left_min: o.cancelledAt ? 0 : minutesLeft(o.placedAt, now, o.etaMin),
    can_cancel: canCancel(status),
    items: items.map((i) => ({ name: i.name, quantity: i.qty, price: i.price })),
    timeline: timeline(o.placedAt).map((s) => ({
      stage: s.stage,
      at: s.at.toISOString(),
      done: !o.cancelledAt && s.at <= now,
    })),
    message: `${name}: ${status.replaceAll('_', ' ').toLowerCase()}. The stages run on a fast demo clock.`,
  }
}

export async function cancel(db: Db, u: User, id: string, now = new Date()) {
  const { o } = await mine(db, u, id)
  const s = stageAt(o.placedAt, now, o.cancelledAt)
  if (s === 'CANCELLED') throw new Oops('ALREADY_CANCELLED', 'This order is already cancelled.', 'Nothing more to do.')
  if (!canCancel(s))
    throw new Oops(
      'TOO_LATE_TO_CANCEL',
      `The kitchen has started, the order is ${s.replaceAll('_', ' ').toLowerCase()}.`,
      'Say it cannot be cancelled now.',
    )
  await db
    .update(orders)
    .set({ cancelledAt: now })
    .where(and(eq(orders.id, o.id), isNull(orders.cancelledAt)))
  return { ...(await track(db, u, id, now)), message: 'Cancelled. Nothing will be charged.' }
}

export async function history(db: Db, u: User, now = new Date()) {
  const r = await db
    .select({ o: orders, name: restaurants.name })
    .from(orders)
    .innerJoin(restaurants, eq(restaurants.id, orders.placeId))
    .where(eq(orders.userId, u.id))
    .orderBy(desc(orders.placedAt))
    .limit(30)
  return r.map(({ o, name }) => ({
    order_id: o.id,
    restaurant: name,
    total: o.total,
    placed_at: o.placedAt.toISOString(),
    status: stageAt(o.placedAt, now, o.cancelledAt),
  }))
}
