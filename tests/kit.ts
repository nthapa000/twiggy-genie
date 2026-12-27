import { expect } from 'vitest'
import { db as open } from '@/db/client'
import { evalToken, who } from '@/svc/auth'
import type { User } from '@/svc/auth'
import { Oops } from '@/svc/oops'

// no DATABASE_URL in tests, so this is the in-memory Postgres
export const db = await open()

// a fresh person, made the same way as the graders do it
export async function person(p: Record<string, unknown> = {}): Promise<User> {
  const { token } = await evalToken(db, { diet: 'nonveg', allergens: [], city: 'Bengaluru', ...p })
  const u = await who(db, token)
  if (!u) throw new Error('no user')
  return u
}

// runs something that must fail and gives back the reason
export async function fails(run: Promise<unknown>): Promise<Oops> {
  const e: unknown = await run.then(
    (v) => new Error(`should have failed, got ${JSON.stringify(v)}`),
    (x: unknown) => x,
  )
  expect(e).toBeInstanceOf(Oops)
  return e as Oops
}
