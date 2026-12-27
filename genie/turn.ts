import { asc, desc, eq } from 'drizzle-orm'
import { decide } from '@/core/decide'
import { isCancel, isYes } from '@/core/yes'
import type { Db } from '@/db/client'
import { messages } from '@/db/schema'
import type { User } from '@/svc/auth'
import { usuals } from '@/svc/memory'
import { run } from './agent'
import type { Choice } from './agent'
import { confirm } from './confirm'
import type { CartView, Event } from './events'
import { plain, question } from './plain'
import { press } from './press'
import type { Press } from './press'
import { prompt } from './prompt'
import { save, say, start } from './session'
import type { Session } from './session'
import { openShop } from './shop'

export type Turn = {
  db: Db
  u: User
  token: string
  text: string
  chatId?: string
  // the yes button sends the id of the card it was on
  confirmId?: string
  press?: Press
  models: Choice[]
  emit: (e: Event) => void
}
const PAST = 8

async function past(db: Db, chat: string) {
  const rows = await db.select().from(messages).where(eq(messages.chatId, chat)).orderBy(desc(messages.id)).limit(PAST)
  return rows.reverse().map((m) => ({ role: m.role, content: m.text || '(showed results)' }))
}

async function answer(s: Session, models: Choice[]) {
  const usual = await usuals(s.db, s.u)
  const cart = await s.shop.run('view_cart')
  const lines = (cart.lines ?? []) as { problem?: string }[]
  // a rule said in this message may rule out something already in the cart
  if (lines.some((l) => l.problem)) s.emit({ type: 'cart', cart: cart as unknown as CartView })
  const move = decide(s.text, { cart: lines.length, offered: s.offered.length, usuals: usual.length, asked: s.asked })
  // a preview stands only until the next message
  s.pending = null
  const history = await past(s.db, s.id)
  const spent = await run(
    s,
    models,
    prompt(s, lines, usual),
    [...history, { role: 'user', content: s.text }],
    move === 'ask',
  )
  if (!spent) {
    const had = s.asked
    s.asked = false
    await plain(s, had && move === 'ask' ? 'act' : move, usual)
  } else if (move === 'ask' && !s.asked) question(s)
  return spent
}

// one message in, a stream of events out
export async function turn(t: Turn) {
  const began = Date.now()
  const shop = await openShop(t.token)
  try {
    const s = await start(t.db, t.u, t.chatId, t.text, shop, t.emit)
    t.emit({ type: 'start', chat: s.id })
    const yes = t.confirmId !== undefined
    let spent = null
    if (t.press) await press(s, t.press)
    else if (yes && s.pending?.id !== t.confirmId) say(s, 'That card is out of date. Ask me to preview again.')
    else if (yes || (s.pending && isYes(t.text))) {
      s.asked = false
      await confirm(s)
    } else if (s.pending && isCancel(t.text)) {
      // the card on screen is what they mean, not an order already placed
      s.pending = null
      say(s, 'Closed that card. Nothing was ordered, and earlier orders are unchanged.')
    } else spent = await answer(s, t.models)
    await save(s)
    const cost = spent ?? { model: 'none', tokIn: 0, tokOut: 0 }
    t.emit({ type: 'done', ...cost, tools: s.tools })
    // oldest first, so the reply sorts after the message
    if (!t.press)
      await t.db.insert(messages).values([
        { chatId: s.id, role: 'user', text: t.text },
        { chatId: s.id, role: 'assistant', text: s.spoken, tools: s.tools, ms: Date.now() - began, ...spent },
      ])
  } finally {
    await shop.close()
  }
}

export const history = (db: Db, chat: string) =>
  db.select().from(messages).where(eq(messages.chatId, chat)).orderBy(asc(messages.id))
