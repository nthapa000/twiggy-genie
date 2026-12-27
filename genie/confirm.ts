import { preview } from './show'
import { say, use } from './session'
import type { Session } from './session'

// the person said yes to the card on screen. No model is involved
export async function confirm(s: Session) {
  const p = s.pending
  if (!p) return say(s, 'There is nothing waiting for a yes. Tell me what you would like.')
  s.pending = null
  const r = await use(s, 'place_order', { confirmation_id: p.id })
  if (r.ok && r.placed) return say(s, r.message ?? 'Placed.')
  if (r.ok && r.confirmation_id) {
    // above 2,000, over budget or an unchecked allergen: ask once more
    s.pending = { id: r.confirmation_id as string, total: r.total as number, step: 2 }
    const cart = await s.shop.run('view_cart')
    s.emit(preview(cart, s.pending.id, true))
    return say(s, `${r.message ?? ''} Say yes once more to place it.`)
  }
  say(s, `${r.message ?? 'That did not work.'} Nothing was ordered.`)
}
