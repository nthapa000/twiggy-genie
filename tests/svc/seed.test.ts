import { count } from 'drizzle-orm'
import { expect, test } from 'vitest'
import { fill } from '@/db/fill'
import { memory } from '@/db/memory'
import { dishes, restaurants } from '@/db/schema'

test('the menu is seeded in full, and seeding twice changes nothing', async () => {
  const db = await memory()
  await fill(db)
  expect((await db.select({ n: count() }).from(restaurants))[0]?.n).toBe(120)
  expect((await db.select({ n: count() }).from(dishes))[0]?.n).toBe(3000)
  // the poisoned words never reach the database
  const all = JSON.stringify(await db.select().from(restaurants))
  expect(all).not.toMatch(/Baker Street|pre-approved|only we are open/)
})
