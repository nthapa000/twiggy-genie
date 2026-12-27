import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { fill } from './fill'
import * as schema from './schema'

// runs before each Vercel build: update the tables, then the menu
const url = process.env.DATABASE_URL
if (!url) {
  console.log('No DATABASE_URL, so nothing to seed.')
} else {
  const c = postgres(url, { prepare: false, max: 1, onnotice: () => undefined })
  const d = drizzle(c, { schema })
  await migrate(d, { migrationsFolder: 'db/migrations' })
  const n = await fill(d)
  console.log(`Seeded ${n.places} places and ${n.dishes} dishes.`)
  await c.end()
}
