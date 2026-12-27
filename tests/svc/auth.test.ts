import { eq } from 'drizzle-orm'
import { describe, expect, test } from 'vitest'
import { db, fails } from '../kit'
import { tokens, users } from '@/db/schema'
import { evalToken, login, logout, signup, update, who } from '@/svc/auth'

const me = {
  name: 'Asha',
  email: 'asha@example.com',
  password: 'curry-leaf-42',
  diet: 'jain',
  allergens: ['groundnut'],
  budget: 400,
  city: 'Pune',
  line: '4 FC Road',
}

describe('accounts', () => {
  test('sign up, log in, log out', async () => {
    const a = await signup(db, me)
    expect((await who(db, a.token))?.email).toBe('asha@example.com')
    const b = await login(db, { email: 'ASHA@example.com ', password: me.password })
    expect(await who(db, b.token)).toMatchObject({ diet: 'jain', allergens: ['peanut'], budget: 400, city: 'Pune' })
    await logout(db, b.token)
    expect(await who(db, b.token)).toBeNull()
    expect(await who(db, a.token)).not.toBeNull()
  })
  test('passwords and tokens are never stored as they are', async () => {
    const { token } = await login(db, me)
    const u = (await db.select().from(users).where(eq(users.email, me.email)))[0]
    expect(u?.passHash).toMatch(/^\$argon2id\$/)
    expect(JSON.stringify(await db.select().from(tokens))).not.toContain(token)
  })
  test('a wrong password and an unknown email say the same thing', async () => {
    const a = await fails(login(db, { email: me.email, password: 'nope-nope-nope' }))
    const b = await fails(login(db, { email: 'nobody@example.com', password: 'nope-nope-nope' }))
    expect([a.code, a.message]).toEqual([b.code, b.message])
  })
  test('the same email cannot sign up twice, and bad input names the field', async () => {
    expect((await fails(signup(db, me))).code).toBe('EMAIL_TAKEN')
    expect((await fails(signup(db, { ...me, email: 'x' }))).message).toMatch(/email/)
    expect((await fails(signup(db, { ...me, email: 'b@example.com', password: 'short' }))).message).toMatch(/password/)
  })
  test('the profile page may loosen a rule, because a person does it', async () => {
    const { token } = await login(db, me)
    const u = await who(db, token)
    await update(db, u!.id, { diet: 'veg', allergens: [], city: 'Mumbai' })
    expect(await who(db, token)).toMatchObject({ diet: 'veg', allergens: [], city: 'Mumbai' })
  })
})

describe('test token for the graders', () => {
  test.each(['veg', 'jain', 'eggetarian', 'nonveg'])('%s works and every call is a fresh user', async (diet) => {
    const p = { diet, allergens: ['peanut', 'dairy'], city: 'Chennai', budget: 500 }
    const [a, b] = [await evalToken(db, p), await evalToken(db, p)]
    const [x, y] = [await who(db, a.token), await who(db, b.token)]
    expect(x).toMatchObject({ diet, allergens: ['dairy', 'peanut'], city: 'Chennai', budget: 500 })
    expect(x?.id).not.toBe(y?.id)
  })
  test('small differences are fine', async () => {
    const { token } = await evalToken(db, { diet: 'Vegetarian', city: ' bangalore ' })
    expect(await who(db, token)).toMatchObject({ diet: 'veg', allergens: [], budget: null, city: 'Bengaluru' })
    const v = await evalToken(db, { diet: 'vegan', allergens: 'soy, tree nuts', city: 'BOMBAY' })
    expect(await who(db, v.token)).toMatchObject({
      diet: 'veg',
      allergens: ['dairy', 'egg', 'soy', 'tree_nut'],
      city: 'Mumbai',
    })
  })
  test.each([
    [{ diet: 'carnivore', city: 'Pune' }, /diet/],
    [{ diet: 'veg', city: 'Paris' }, /city/],
    [{ diet: 'veg', city: 'Pune', budget: -5 }, /budget/],
    [null, /JSON/],
  ])('bad body %j is explained', async (b, re) => {
    const e = await fails(evalToken(db, b))
    expect(e.status).toBe(400)
    expect(e.message).toMatch(re)
  })
  test('an expired token is nobody', async () => {
    const { token } = await evalToken(db, { diet: 'veg', city: 'Pune' })
    expect(await who(db, token, new Date(Date.now() + 40 * 864e5))).toBeNull()
    expect(await who(db, 'made-up')).toBeNull()
  })
})
