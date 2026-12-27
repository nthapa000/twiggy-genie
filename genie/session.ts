import { tidy } from '@/core/tidy'
import { eq } from 'drizzle-orm'
import { read } from '@/core/read'
import type { Read } from '@/core/read'
import type { Rules } from '@/core/types'
import type { Db } from '@/db/client'
import { chats } from '@/db/schema'
import type { Offer, Pending } from '@/db/schema'
import type { User } from '@/svc/auth'
import { hold } from '@/svc/cart'
import { newId } from '@/svc/oops'
import type { Event } from './events'
import { remember, withRules } from './gate'
import type { Reply, Shop } from './shop'
import { show } from './show'

// what one message needs while it is being answered
export type Session = {
  db: Db
  u: User
  id: string
  text: string
  said: Read
  shop: Shop
  emit: (e: Event) => void
  pending: Pending | null
  offered: Offer[]
  asked: boolean
  rules: Rules
  tools: number
  spoken: string
}

// the chat belongs to one person. A wrong or foreign id starts a new one
export async function load(db: Db, u: User, id: string | undefined) {
  const [c] = id ? await db.select().from(chats).where(eq(chats.id, id)) : []
  if (c && c.userId === u.id) return c
  const [made] = await db
    .insert(chats)
    .values({ id: newId('cht'), userId: u.id })
    .returning()
  if (!made) throw new Error('could not start a chat')
  return made
}

export async function start(
  db: Db,
  u: User,
  id: string | undefined,
  text: string,
  shop: Shop,
  emit: (e: Event) => void,
): Promise<Session> {
  const c = await load(db, u, id)
  const said = read(text)
  const rules = remember({ diet: c.diet ?? 'nonveg', avoid: c.avoid }, said, text)
  if (rules.diet !== 'nonveg' || rules.avoid.length) await hold(db, u, rules)
  const s: Session = {
    db,
    u,
    id: c.id,
    text,
    said,
    shop,
    emit,
    pending: c.pending,
    offered: c.offered,
    asked: c.asked,
    rules,
    tools: 0,
    spoken: '',
  }
  return s
}

export const save = (s: Session) =>
  s.db
    .update(chats)
    .set({ pending: s.pending, offered: s.offered, asked: s.asked, diet: s.rules.diet, avoid: s.rules.avoid })
    .where(eq(chats.id, s.id))

export function say(s: Session, said: string) {
  const text = tidy(said)
  s.spoken += text
  s.emit({ type: 'text', text })
}

// every tool call passes here: add the chat's rules, run it, note what changed, show it
export async function use(s: Session, tool: string, args: Record<string, unknown> = {}): Promise<Reply> {
  s.tools++
  let r = await s.shop.run(tool, withRules(tool, args, s.rules))
  const max = s.said.maxPrice
  // a total above the price in this message is not offered for a yes
  if (tool === 'preview_order' && r.ok && max && (r.total as number) > max)
    r = {
      ok: false,
      code: 'ABOVE_WISH',
      message: `The total is ${r.total as number} rupees, above the ${max} asked for.`,
      next: 'Change the cart to fit, or ask if the higher total is fine.',
    }
  if (tool === 'add_to_cart' && r.ok) s.pending = null
  if (tool === 'preview_order' && r.ok)
    s.pending = {
      id: r.confirmation_id as string,
      total: r.total as number,
      step: 1,
      to: r.deliver_to as string,
      checks: r.checks as string[],
    }
  for (const e of show(tool, r)) {
    if (e.type === 'plates')
      s.offered = e.plates.map((p) => ({ dish_id: p.dish_id, name: p.name, price: p.price, place: p.place }))
    s.emit(e)
  }
  return r
}
