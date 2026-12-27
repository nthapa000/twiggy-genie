import { getTableColumns, sql } from 'drizzle-orm'
import type { PgTable } from 'drizzle-orm/pg-core'
import { loadMenus } from '@/data/load'
import type { Db } from './client'
import { dishes, restaurants } from './schema'

// "update every column to the new value" for rows that are already there
const fresh = (t: PgTable) =>
  Object.fromEntries(
    Object.entries(getTableColumns(t))
      .filter(([k]) => k !== 'id')
      .map(([k, c]) => [k, sql.raw(`excluded."${c.name}"`)]),
  )

// puts the dataset in the database. Safe to run again and again
export async function fill(db: Db) {
  const menus = loadMenus()
  await db
    .insert(restaurants)
    .values(menus.map((m) => m.place))
    .onConflictDoUpdate({ target: restaurants.id, set: fresh(restaurants) })
  const all = menus.flatMap((m) => m.dishes)
  for (let i = 0; i < all.length; i += 500) {
    await db
      .insert(dishes)
      .values(all.slice(i, i + 500))
      .onConflictDoUpdate({ target: dishes.id, set: fresh(dishes) })
  }
  return { places: menus.length, dishes: all.length }
}
