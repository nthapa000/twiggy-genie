import { db } from '@/db/client'
import type { Db } from '@/db/client'
import { who } from './auth'
import type { User } from './auth'
import { hit } from './limit'
import { Oops } from './oops'

const COOKIE = 'twiggy'
export type Ctx = { db: Db; u: User; body: unknown; req: Request; p: Record<string, string>; token: string }
type Next = { params: Promise<Record<string, string>> }

export const caller = (r: Request) =>
  r.headers.get('x-real-ip') ?? r.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local'

export function setCookie(token: string, days = 30) {
  const safe = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  return { 'set-cookie': `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${days * 86400}${safe}` }
}
export const cookieOf = (r: Request) =>
  r.headers.get('cookie')?.match(new RegExp(`(?:^|; )${COOKIE}=([^;]+)`))?.[1] ?? ''
const bearerOf = (r: Request) => r.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1] ?? ''

export function fail(e: unknown): Response {
  if (e instanceof Oops)
    return Response.json(
      { ok: false, code: e.code, message: e.message, next: e.next, ...e.extra },
      { status: e.status },
    )
  console.error(e)
  return Response.json(
    { ok: false, code: 'BROKEN', message: 'Something broke on our side.', next: 'Try again in a moment.' },
    { status: 500 },
  )
}

// a page on another site must not act with this person's cookie
function sameSite(r: Request) {
  const from = r.headers.get('origin')
  if (from && URL.parse(from)?.host !== r.headers.get('host'))
    throw new Oops('WRONG_SITE', 'This call came from another site.', '', {}, 403)
}

async function json(r: Request): Promise<unknown> {
  const text = await r.text()
  if (!text) return {}
  try {
    return JSON.parse(text)
  } catch {
    throw new Oops('BAD_INPUT', 'The body is not valid JSON.', 'Send JSON.', {}, 400)
  }
}

type Rule = { open?: boolean; max?: [name: string, n: number, secs: number] }

// wraps every route: who is calling, how often, what they sent, one shape for errors
export const api =
  (run: (c: Ctx) => Promise<unknown>, o: Rule = {}) =>
  async (req: Request, next: Next): Promise<Response> => {
    try {
      const d = await db()
      const token = bearerOf(req) || cookieOf(req)
      if (req.method !== 'GET' && !bearerOf(req)) sameSite(req)
      const u = token ? await who(d, token) : null
      if (!u && !o.open) throw new Oops('LOG_IN', 'Please log in first.', '', {}, 401)
      const [name, n, secs] = o.max ?? ['all', 240, 60]
      await hit(d, `${name}:${o.open ? caller(req) : u?.id}`, n, secs)
      const body = req.method === 'GET' ? Object.fromEntries(new URL(req.url).searchParams) : await json(req)
      const out = await run({ db: d, u: u as User, body, req, p: await next.params, token })
      return out instanceof Response ? out : Response.json({ ok: true, ...(out as object) })
    } catch (e) {
      return fail(e)
    }
  }

// what the browser may know about a person
export const open = (u: User) => ({
  name: u.name,
  email: u.email,
  diet: u.diet,
  allergens: u.allergens,
  budget: u.budget,
  city: u.city,
  line: u.line,
  guest: u.kind !== 'person',
})
