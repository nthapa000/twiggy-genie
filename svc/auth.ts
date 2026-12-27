import { createHash, randomBytes } from 'node:crypto'
import { hash, verify } from '@node-rs/argon2'
import { and, eq, gt } from 'drizzle-orm'
import { z } from 'zod'
import { mid } from '@/core/eta'
import type { Db } from '@/db/client'
import { tokens, users } from '@/db/schema'
import { menus } from './catalog'
import { Oops, newId, parse } from './oops'
import { profile } from './profile'
import type { Profile } from './profile'

export type User = typeof users.$inferSelect
const DAY = 864e5
const sha = (s: string) => createHash('sha256').update(s).digest('hex')

const account = z.object({
  name: z.string().trim().min(1).max(60),
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(10).max(200),
})
const secret = z.object({ email: z.string().trim().toLowerCase(), password: z.string().max(200) })

// we know the city, not the street, so the middle of its restaurants stands in
async function spot(db: Db, city: string) {
  const all = (await menus(db)).map((m) => m.place)
  const here = all.filter((p) => p.city.toLowerCase() === city.toLowerCase())
  if (!here[0]) {
    const known = [...new Set(all.map((p) => p.city))].join(', ')
    throw new Oops('BAD_INPUT', `city: we deliver in ${known}`, 'Fix this field and try again.', {}, 400)
  }
  return { city: here[0].city, ...mid(here) }
}

export async function mint(db: Db, userId: string, kind: 'web' | 'mcp', days: number): Promise<string> {
  const token = `twg_${randomBytes(32).toString('base64url')}`
  await db.insert(tokens).values({ hash: sha(token), userId, kind, expiresAt: new Date(Date.now() + days * DAY) })
  return token
}

// the person behind a token, or nobody
export async function who(db: Db, token: string, now = new Date()): Promise<User | null> {
  const [r] = await db
    .select({ u: users })
    .from(tokens)
    .innerJoin(users, eq(users.id, tokens.userId))
    .where(and(eq(tokens.hash, sha(token)), gt(tokens.expiresAt, now)))
  return r?.u ?? null
}

async function add(db: Db, p: Profile, o: Partial<User>): Promise<User> {
  const at = await spot(db, p.city)
  const [u] = await db
    .insert(users)
    .values({ id: newId('usr'), name: 'Guest', ...p, ...at, ...o })
    .onConflictDoNothing()
    .returning()
  if (!u) throw new Oops('EMAIL_TAKEN', 'This email already has an account.', 'Log in instead.')
  return u
}

export async function signup(db: Db, body: unknown) {
  const a = parse(account, body)
  const p = parse(profile, body)
  const u = await add(db, p, { name: a.name, email: a.email, passHash: await hash(a.password) })
  return { user: u, token: await mint(db, u.id, 'web', 30) }
}

// checked when the email is unknown, so both answers take the same time
let decoy: Promise<string> | undefined

export async function login(db: Db, body: unknown) {
  const a = parse(secret, body)
  const [u] = await db.select().from(users).where(eq(users.email, a.email))
  const ok = await verify(u?.passHash ?? (await (decoy ??= hash('nobody'))), a.password)
  if (!u?.passHash || !ok) throw new Oops('WRONG_LOGIN', 'Email or password is wrong.', 'Try again.', {}, 401)
  return { user: u, token: await mint(db, u.id, 'web', 30) }
}

export const logout = (db: Db, token: string) => db.delete(tokens).where(eq(tokens.hash, sha(token)))

// the contract with the graders: a fresh user on every call
export async function evalToken(db: Db, body: unknown) {
  const u = await add(db, parse(profile, body), { name: 'Test user', kind: 'eval' })
  return { token: await mint(db, u.id, 'mcp', 7) }
}

// someone trying Genie without an account. The first city in the data, until they change it
export async function guest(db: Db, body: unknown = {}) {
  const city = (body as { city?: string } | null)?.city ?? (await menus(db))[0]?.place.city
  const u = await add(db, parse(profile, { city }), { kind: 'demo' })
  return { user: u, token: await mint(db, u.id, 'web', 7) }
}

// guests may look around and fill a cart, but only an account can order
export function member(u: User) {
  if (u.kind === 'demo')
    throw new Oops(
      'LOGIN_REQUIRED',
      'Please log in to place your order. Your cart is kept.',
      'Ask them to log in.',
      {},
      401,
    )
}

// the only way to loosen a rule: the person changes their own profile
export async function update(db: Db, id: string, body: unknown): Promise<User> {
  const [old] = await db.select().from(users).where(eq(users.id, id))
  if (!old) throw new Oops('NOT_FOUND', 'No such account.', '', {}, 404)
  const b = body as Record<string, unknown> | null
  // moving to a new city also needs a new street
  const line = b?.line ?? (b?.city && b.city !== old.city ? undefined : old.line)
  const p = parse(profile, { diet: old.diet, allergens: old.allergens, city: old.city, budget: old.budget, ...b, line })
  const name = z.string().trim().min(1).max(60).catch(old.name).parse(b?.name)
  const [u] = await db
    .update(users)
    .set({ ...p, ...(await spot(db, p.city)), name })
    .where(eq(users.id, id))
    .returning()
  return u ?? old
}
