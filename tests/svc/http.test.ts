import { describe, expect, test } from 'vitest'
import * as login from '@/app/api/auth/login/route'
import * as logout from '@/app/api/auth/logout/route'
import * as signup from '@/app/api/auth/signup/route'
import * as cart from '@/app/api/cart/route'
import * as items from '@/app/api/cart/items/route'
import * as evalToken from '@/app/api/eval/token/route'
import * as me from '@/app/api/me/route'
import * as orders from '@/app/api/orders/route'
import * as preview from '@/app/api/orders/preview/route'
import * as stream from '@/app/api/orders/[id]/stream/route'
import * as places from '@/app/api/restaurants/route'

const no = { params: Promise.resolve({}) }
type H = (r: Request, c: { params: Promise<Record<string, string>> }) => Promise<Response>
async function hit(h: H, method: string, body?: unknown, extra: Record<string, string> = {}, path = '/x', p = no) {
  const r = await h(
    new Request(`http://twiggy.test${path}`, {
      method,
      headers: { host: 'twiggy.test', 'content-type': 'application/json', ...extra },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
    p,
  )
  return { r, b: (r.headers.get('content-type')?.includes('json') ? await r.json() : null) as Record<string, unknown> }
}
const acc = (n: string) => ({
  name: 'Ravi',
  email: `${n}@example.com`,
  password: 'long-enough-1',
  diet: 'nonveg',
  allergens: ['peanut'],
  city: 'Bengaluru',
})
const cookie = (r: Response) => ({ cookie: r.headers.get('set-cookie')?.split(';')[0] ?? '' })

describe('web api', () => {
  test('sign up sets a safe cookie, and the cookie opens the profile', async () => {
    const { r, b } = await hit(signup.POST, 'POST', acc('ravi'))
    expect(r.status).toBe(200)
    expect(r.headers.get('set-cookie')).toMatch(/HttpOnly.*SameSite=Lax/i)
    expect(JSON.stringify(b)).not.toMatch(/pass|argon|twg_/i)
    expect((await hit(me.GET, 'GET', undefined, cookie(r))).b).toMatchObject({
      user: { name: 'Ravi', allergens: ['peanut'] },
    })
    const p = await hit(me.PATCH, 'PATCH', { budget: 300 }, cookie(r))
    expect(p.b).toMatchObject({ user: { budget: 300, allergens: ['peanut'] } })
    await hit(logout.POST, 'POST', {}, cookie(r))
    expect((await hit(me.GET, 'GET', undefined, cookie(r))).r.status).toBe(401)
  })
  test('a whole order by the web api', async () => {
    const h = cookie((await hit(signup.POST, 'POST', acc('web'))).r)
    const s = await hit(places.GET, 'GET', undefined, h, '/api/restaurants?query=masala+dosa&max_price=400')
    const d = (s.b.restaurants as { dishes: { dish_id: string }[] }[])[0]!.dishes[0]!
    await hit(items.POST, 'POST', { dish_id: d.dish_id, quantity: 1 }, h)
    expect(((await hit(cart.GET, 'GET', undefined, h)).b.lines as unknown[]).length).toBe(1)
    const p = await hit(preview.POST, 'POST', {}, h)
    const o = await hit(orders.POST, 'POST', { confirmation_id: p.b.confirmation_id }, h)
    expect(o.b).toMatchObject({ placed: true })
    expect((await hit(orders.GET, 'GET', undefined, h)).b.orders).toHaveLength(1)
    const live = await hit(stream.GET, 'GET', undefined, h, '/x', {
      params: Promise.resolve({ id: String(o.b.order_id) }),
    })
    expect(live.r.headers.get('content-type')).toMatch('text/event-stream')
    const first = await live.r.body!.getReader().read()
    expect(new TextDecoder().decode(first.value)).toMatch(/data: .*"status":"PLACED"/)
  })
  test('errors have one shape and the right status', async () => {
    expect((await hit(cart.GET, 'GET')).r.status).toBe(401)
    const e = await hit(login.POST, 'POST', { email: 'ravi@example.com', password: 'wrong-wrong' })
    expect(e.r.status).toBe(401)
    expect(e.b).toMatchObject({ ok: false, code: 'WRONG_LOGIN' })
    const bad = await evalToken.POST(new Request('http://twiggy.test/', { method: 'POST', body: '{oops' }), no)
    expect(bad.status).toBe(400)
  })
  test('another website cannot use your cookie to change things', async () => {
    const h = cookie((await hit(signup.POST, 'POST', acc('csrf'))).r)
    const x = await hit(items.POST, 'POST', { dish_id: 'D0001' }, { ...h, origin: 'https://evil.example' })
    expect(x.r.status).toBe(403)
  })
  test('guessing passwords is slowed down', async () => {
    const ip = { 'x-real-ip': '9.9.9.9' }
    const codes: number[] = []
    for (let i = 0; i < 12; i++)
      codes.push((await hit(login.POST, 'POST', { email: 'ravi@example.com', password: 'guess-guess' }, ip)).r.status)
    expect(codes.at(-1)).toBe(429)
  })
})
