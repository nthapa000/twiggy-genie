import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>

// one pool per server process, also across hot reloads
const keep = globalThis as { twiggyDb?: Promise<Db> }

async function open(): Promise<Db> {
  const url = process.env.DATABASE_URL
  // prepare is off because the Neon pooler shares connections
  if (url) return drizzle(postgres(url, { prepare: false, max: 5 }), { schema })
  if (process.env.VERCEL) throw new Error('DATABASE_URL is not set')
  // no database on this machine: use one that lives in memory
  return (await import('./memory')).memory()
}

export const db = () => (keep.twiggyDb ??= open())
