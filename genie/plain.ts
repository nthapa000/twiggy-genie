import type { Reply } from './shop'
import type { Move } from '@/core/decide'
import { isCancel } from '@/core/yes'
import { count, edit } from './edit'
import { ideas, slotAt } from '@/core/mood'
import { say, use } from './session'
import type { Session } from './session'

// ordering with no model at all: used when every model is down or out of quota
const NTH = /\b(first|second|third) one\b/i
// "order 12 dal makhani"
const MANY = /\b(?:order|get me|send|i want|mangwa) (\d+|two|three|four|five|six|seven|eight|nine|ten)\b/i
const WANTS = /\b(order|get me|i want|i'll have|send|mangwa)\b/i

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
  if (isCancel(t)) {
    const o = await use(s, 'track_order')
    const r: Reply = o.ok ? await use(s, 'cancel_order', { order_id: o.order_id }) : o
    return say(s, r.message ?? '')
  }
  if (/\bcancel\b/i.test(t)) return say(s, 'Nothing has changed. To cancel your latest order, say "cancel my order".')
  if (/\b(where|track|status|kahan)\b/i.test(t)) return say(s, (await use(s, 'track_order')).message ?? '')
  const n = t.match(/\b(?:make it|for) (\w+)/i)?.[1]
  const many = count(n ?? t.match(MANY)?.[1])
  const nth = t.match(NTH)?.[1]?.toLowerCase()
  if (nth) {
    const pick = s.offered[['first', 'second', 'third'].indexOf(nth)]
    if (pick) return add(s, pick.dish_id, many, 'add')
  }
  if (await edit(s, (dish, qty) => add(s, dish, qty, 'set'))) return
  if (move === 'ask') return question(s)
  if (/\busual\b/i.test(t) && usuals[0]) return add(s, usuals[0].dish_id, 1, 'add')
  const r = await use(s, 'search_restaurants', { query: t })
  const top = s.offered[0]
  // only an exact match is put in the cart without being picked
  if (r.ok && r.exact && top && WANTS.test(t)) return add(s, top.dish_id, many, 'add')
  say(s, r.ok && r.exact ? 'Pick a dish, or say "the second one".' : (r.message ?? ''))
}
