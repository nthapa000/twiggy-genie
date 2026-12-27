import { describe, expect, test } from 'vitest'
import { db, fails, person } from '../kit'
import { guest, signup } from '@/svc/auth'
import { carry, put, view } from '@/svc/cart'
import { menus } from '@/svc/catalog'
import { place, preview } from '@/svc/order'

const all = await menus(db)
const dosa = all
  .filter((m) => m.place.city === 'Bengaluru' && m.place.open)
  .flatMap((m) => m.dishes)
  .find((d) => d.name.startsWith('Masala Dosa'))!
const account = (email: string) =>
  signup(db, {
    name: 'Asha',
    email,
    password: 'long enough pass',
    diet: 'nonveg',
    allergens: [],
    city: 'Bengaluru',
  })
async function filled() {
  const { user } = await guest(db, { city: 'Bengaluru' })
  await put(db, user, { dish_id: dosa.id, quantity: 2 })
  return user
}

describe('a guest cannot order', () => {
  test('they see the price and time, but cannot place', async () => {
    const g = await filled()
    const p = await preview(db, g)
    expect(p.total).toBe(dosa.price * 2)
    expect(p.eta_min).toBeGreaterThan(0)
    expect(await fails(place(db, g, p.confirmation_id))).toMatchObject({ code: 'LOGIN_REQUIRED', status: 401 })
  })
  test('the graders token and an account can still order', async () => {
    const e = await person()
    await put(db, e, { dish_id: dosa.id, quantity: 1 })
    expect((await place(db, e, (await preview(db, e)).confirmation_id)).placed).toBe(true)
    const { user } = await account('order@example.com')
    await put(db, user, { dish_id: dosa.id, quantity: 1 })
    expect((await preview(db, user)).confirmation_id).toBeTruthy()
  })
})

describe('the cart follows the guest into an account', () => {
  test('a new account gets what the guest had', async () => {
    const g = await filled()
    const { user } = await account('carry@example.com')
    await carry(db, g, user)
    expect((await view(db, user)).lines).toMatchObject([{ dish_id: dosa.id, quantity: 2 }])
  })
  test('an empty guest cart does not wipe the account cart', async () => {
    const { user: g } = await guest(db, { city: 'Bengaluru' })
    const { user } = await account('keep@example.com')
    await put(db, user, { dish_id: dosa.id, quantity: 1 })
    await carry(db, g, user)
    expect((await view(db, user)).lines).toHaveLength(1)
  })
  test('nothing moves from a real account', async () => {
    const a = await person()
    await put(db, a, { dish_id: dosa.id, quantity: 1 })
    const b = await person()
    await carry(db, a, b)
    expect((await view(db, b)).lines).toEqual([])
  })
})
