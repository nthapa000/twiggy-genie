import { and, eq, lt, sql } from 'drizzle-orm'
import type { Db } from '@/db/client'
import { rateLimits } from '@/db/schema'
import { Oops } from './oops'

// counts calls in fixed windows. One row per caller per window
export async function hit(db: Db, who: string, max: number, secs: number, now = Date.now()) {
  const win = Math.floor(now / 1000 / secs)
  const [r] = await db
    .insert(rateLimits)
    .values({ who, win, n: 1 })
    .onConflictDoUpdate({ target: [rateLimits.who, rateLimits.win], set: { n: sql`${rateLimits.n} + 1` } })
    .returning()
  // the first call of a window clears this caller's old rows
  if (r?.n === 1) await db.delete(rateLimits).where(and(eq(rateLimits.who, who), lt(rateLimits.win, win)))
  if ((r?.n ?? 0) > max)
    throw new Oops(
      'RATE_LIMITED',
      'Too many calls in a short time.',
      `Wait up to ${secs} seconds and try again.`,
      {},
      429,
    )
}
