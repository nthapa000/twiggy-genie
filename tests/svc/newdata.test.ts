// nothing in the code may depend on which places the dataset happens to have
import { describe, expect, test } from 'vitest'
import { db, fails } from '../kit'
import { restaurants } from '@/db/schema'
import { evalToken, who } from '@/svc/auth'

const [any] = await db.select().from(restaurants).limit(1)
await db.insert(restaurants).values({ ...any!, id: 'R900', name: 'Test Kitchen', city: 'Jaipur' })

describe('a city added to the data', () => {
  test('can be used at once, in any letter case', async () => {
    const { token } = await evalToken(db, { diet: 'veg', city: 'jaipur' })
    expect(await who(db, token)).toMatchObject({ city: 'Jaipur', lat: any!.lat })
  })
  test('a city with no restaurant is refused, and the refusal lists the real ones', async () => {
    const e = await fails(evalToken(db, { diet: 'veg', city: 'Paris' }))
    expect(e.message).toMatch(/city.*Jaipur/)
    expect(e.status).toBe(400)
  })
})
