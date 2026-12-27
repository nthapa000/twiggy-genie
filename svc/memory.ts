import { and, desc, eq, gte, isNull, sql } from 'drizzle-orm'
import type { Db } from '@/db/client'
import { orderItems, orders, restaurants, users } from '@/db/schema'
import type { User } from './auth'

// "your usual": a dish ordered twice or more. Nothing is guessed about the person
export async function usuals(db: Db, u: User) {
  const times = sql<number>`count(distinct ${orders.id})::int`
  return db
    .select({ dish_id: orderItems.dishId, name: orderItems.name, place: restaurants.name, times })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .innerJoin(restaurants, eq(restaurants.id, orders.placeId))
    .where(and(eq(orders.userId, u.id), isNull(orders.cancelledAt), gte(orders.placedAt, u.memoryFrom)))
    .groupBy(orderItems.dishId, orderItems.name, restaurants.name)
    .having(sql`count(distinct ${orders.id}) >= 2`)
    .orderBy(desc(times))
    .limit(3)
}

// the button that clears it
export const forget = (db: Db, id: string, now = new Date()) =>
  db.update(users).set({ memoryFrom: now }).where(eq(users.id, id))
