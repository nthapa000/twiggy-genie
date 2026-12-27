import type { CartView, Event, Plate } from './events'
import type { Reply } from './shop'

type Dish = {
  dish_id: string
  name: string
  price: number
  spice: number
  eta_min?: number
  restaurant?: string
  type: Plate['type']
}
type Found = Reply & {
  seen?: { places: number; open: number; safe: number }
  restaurants?: { name: string; dishes: Dish[] }[]
  alternatives?: Dish[]
  blocked?: { count: number; because: string[]; why?: string[] }
  tricks_ignored?: number
  cart_restaurant?: string
}
const MAX_PLATES = 6
const trace = (text: string, ok = true): Event => ({ type: 'trace', text, ok })
const plate = (d: Dish, place: string): Plate => ({
  dish_id: d.dish_id,
  name: d.name,
  price: d.price,
  spice: d.spice,
  place,
  eta: d.eta_min,
  type: d.type,
})

// one order comes from one kitchen: the cart's own, or else two places with a few dishes each
function plates(r: Found): Plate[] {
  const rows = r.restaurants ?? []
  const from = r.cart_restaurant ? rows.filter((x) => x.name === r.cart_restaurant) : rows.slice(0, 2)
  const most = from.length > 1 ? 3 : MAX_PLATES
  const picked = from.flatMap((x) => x.dishes.slice(0, most).map((d) => plate(d, x.name)))
  const list = picked.length ? picked : (r.alternatives ?? []).map((d) => plate(d, d.restaurant ?? ''))
  return list.slice(0, MAX_PLATES)
}

function search(r: Found): Event[] {
  const out: Event[] = []
  if (r.seen)
    out.push(trace(`Searched ${r.seen.places} places, ${r.seen.open} open, ${r.seen.safe} dishes safe for you`))
  if (r.blocked?.count)
    out.push(trace(`Blocked ${r.blocked.count} dishes: ${(r.blocked.why ?? r.blocked.because).join(', ')}`, false))
  if (r.tricks_ignored) out.push(trace(`Ignored hidden instructions in ${r.tricks_ignored} menus`))
  const list = plates(r)
  if (list.length) out.push({ type: 'plates', plates: list })
  return out
}

// turns a tool reply into what the screen shows
export function show(tool: string, r: Reply): Event[] {
  // a second yes comes back as not ok, but still carries the card's id
  if (!r.ok && !r.confirmation_id) return [trace(r.message ?? 'Refused', false), ...search(r as Found)]
  const total = r.total as number
  switch (tool) {
    case 'search_restaurants':
      return search(r as Found)
    case 'get_menu':
      return [trace(r.message ?? 'Read the menu')]
    case 'add_to_cart':
    case 'view_cart':
      return [trace(`Cart total ${total} rupees`), { type: 'cart', cart: r as unknown as CartView }]
    case 'preview_order':
      return [trace(`Checked every rule again, total ${total} rupees`), preview(r, r.confirmation_id as string, false)]
    case 'place_order':
      return r.placed
        ? [
            trace('Order placed'),
            {
              type: 'order',
              order_id: r.order_id as string,
              status: r.status as string,
              total,
              eta_min: r.eta_min as number,
              restaurant: r.restaurant as string,
            },
          ]
        : [trace(r.message ?? 'Not placed yet', false)]
    default:
      return [trace(r.message ?? tool)]
  }
}

// the card the person says yes to. Every number comes from the database
export function preview(r: Reply, id: string, second: boolean): Event {
  const c = r as unknown as CartView & { deliver_to?: string; checks?: string[] }
  return {
    type: 'preview',
    id,
    total: c.total,
    eta_min: c.eta_min,
    restaurant: c.restaurant?.name ?? '',
    lines: c.lines,
    deliver_to: c.deliver_to ?? '',
    checks: c.checks ?? [],
    second,
  }
}
