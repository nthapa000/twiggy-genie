import { inArray } from 'drizzle-orm'
import { total } from '@/core/money'
import type { Db } from '@/db/client'
import { dishes, restaurants } from '@/db/schema'

export type Pick = { id: string; qty: number }
const MOST = 20
const ONE = /^(D\d{4})\.([1-9]|1\d|20)$/

// anyone can type an address, so only the exact shape is kept
export function picks(d: unknown): Pick[] {
  if (typeof d !== 'string') return []
  const out = new Map<string, number>()
  for (const part of d.slice(0, 600).split(',')) {
    const [, id, qty] = ONE.exec(part) ?? []
    if (id && !out.has(id) && out.size < MOST) out.set(id, Number(qty))
  }
  return [...out].map(([id, qty]) => ({ id, qty }))
}

// what a friend sees. Names and prices are today's, from the database, never from the link
export async function shared(db: Db, list: Pick[]) {
  if (!list.length) return null
  const ids = list.map((p) => p.id)
  const found = await db.select().from(dishes).where(inArray(dishes.id, ids))
  const rows = list.flatMap((p) => {
    const d = found.find((x) => x.id === p.id)
    return d ? [{ d, qty: p.qty }] : []
  })
  const first = rows[0]?.d.placeId
  if (!first) return null
  const all = await db
    .select()
    .from(restaurants)
    .where(inArray(restaurants.id, [first]))
  // one order comes from one restaurant, so a mixed link shows the first one only
  const lines = rows
    .filter((r) => r.d.placeId === first)
    .map((r) => ({ id: r.d.id, name: r.d.name, type: r.d.veg, price: r.d.price, qty: r.qty }))
  return { place: all[0]?.name ?? '', lines, total: total(lines) }
}
