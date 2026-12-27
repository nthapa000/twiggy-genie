import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import type { Db } from './client'
import * as schema from './schema'
import { fill } from './fill'

// a real Postgres inside this process, for tests and for a laptop with no database
export async function memory(): Promise<Db> {
  const d = drizzle(new PGlite(), { schema })
  await migrate(d, { migrationsFolder: 'db/migrations' })
  await fill(d)
  return d
}
