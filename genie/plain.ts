import type { Reply } from './shop'
import type { Move } from '@/core/decide'
import { ideas, slotAt } from '@/core/mood'
import { say, use } from './session'
import type { Session } from './session'

// ordering with no model at all: used when every model is down or out of quota
const NUM: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, ek: 1, do: 2, teen: 3, char: 4 }
const MANY = /\b(?:make it|for) (\d+|one|two|three|four|five|ek|do|teen|char)\b/i
const NTH = /\b(first|second|third) one\b/i
const WANTS = /\b(order|get me|i want|i'll have|send|mangwa)\b/i
const count = (w: string | undefined) => (w ? (NUM[w.toLowerCase()] ?? Number(w)) : 1)

export function question(s: Session) {
  s.asked = true
  const options = ideas(slotAt(new Date()), null).map((i) => i.label)
  s.emit({ type: 'ask', question: 'What are you in the mood for?', options })
}

async function review(s: Session) {
  const r = await use(s, 'preview_order')
  say(s, r.ok ? `${r.message ?? ''} Say yes to place it.` : (r.message ?? 'I could not preview that.'))
}

async function add(s: Session, dish: string, quantity: number, mode: 'add' | 'set') {
  const r = await use(s, 'add_to_cart', { dish_id: dish, quantity, mode })
  if (r.ok) await review(s)
  else say(s, r.message ?? 'I could not add that.')
}

export async function plain(s: Session, move: Move, usuals: { dish_id: string }[]) {
  const t = s.text
  if (move === 'talk') return say(s, 'Hello. Tell me what you would like to eat, with any budget or allergy.')
  if (/\bcancel\b/i.test(t)) {
    const o = await use(s, 'track_order')
    const r: Reply = o.ok ? await use(s, 'cancel_order', { order_id: o.order_id }) : o
    return say(s, r.message ?? '')
  }
  if (/\b(where|track|status|kahan)\b/i.test(t)) return say(s, (await use(s, 'track_order')).message ?? '')
  const n = t.match(MANY)?.[1]
  const nth = t.match(NTH)?.[1]?.toLowerCase()
  if (nth) {
    const pick = s.offered[['first', 'second', 'third'].indexOf(nth)]
    if (pick) return add(s, pick.dish_id, count(n), 'add')
  }
  if (/\bmake it\b/i.test(t) && n) {
    const cart = await s.shop.run('view_cart')
    const lines = (cart.lines ?? []) as { dish_id: string }[]
    const only = lines.length === 1 ? lines[0] : undefined
    if (only) return add(s, only.dish_id, count(n), 'set')
  }
  if (move === 'ask') return question(s)
  if (/\busual\b/i.test(t) && usuals[0]) return add(s, usuals[0].dish_id, 1, 'add')
  const r = await use(s, 'search_restaurants', { query: t })
  const top = s.offered[0]
  // only an exact match is put in the cart without being picked
  if (r.ok && r.exact && top && WANTS.test(t)) return add(s, top.dish_id, count(n), 'add')
  say(s, r.ok && r.exact ? 'Pick a dish, or say "the second one".' : (r.message ?? ''))
}
