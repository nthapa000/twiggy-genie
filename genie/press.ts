import type { Session } from './session'
import { say, use } from './session'

export type Press = { action: 'add' | 'set' | 'preview'; dish_id?: string; quantity?: number; replace?: boolean }

// a button on the screen. It goes through the same tools and rules as speech, with no model
export async function press(s: Session, p: Press) {
  // a tap changes the subject, so an older card can no longer be said yes to
  s.pending = null
  if (p.action === 'preview') return use(s, 'preview_order')
  const r = await use(s, 'add_to_cart', {
    dish_id: p.dish_id,
    quantity: p.quantity ?? 1,
    mode: p.action,
    replace_cart: p.replace ?? false,
  })
  if (r.code === 'OTHER_RESTAURANT') s.emit({ type: 'swap', dish_id: p.dish_id ?? '', text: r.message ?? '' })
  else if (!r.ok) {
    say(s, r.message ?? 'That did not work.')
    // redraw the cart, so a dish that now breaks a rule is marked
    await use(s, 'view_cart')
  }
  return r
}
