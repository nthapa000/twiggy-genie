'use client'
import Link from 'next/link'
import { rupees } from './api'
import { useGuest } from './signin'
import { Share } from './share'
import { Food } from './mark'
import type { Genie } from './use-genie'

export function Cart({ g }: { g: Genie }) {
  const c = g.cart
  // asked again when the cart changes, because the first dish is what makes a guest
  const { guest } = useGuest(c.total)
  const set = (dish_id: string, quantity: number, name: string) =>
    g.press({ action: 'set', dish_id, quantity }, quantity ? `${name}, make it ${quantity}` : `Remove ${name}`)
  const step = 'size-8 rounded border border-rim font-bold disabled:opacity-40'
  return (
    <aside aria-label="Your cart" className="bg-ink p-5 text-page lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto">
      <h2 className="font-head text-3xl font-bold">Your cart</h2>
      <p className="text-mute">{c.restaurant?.name ?? 'Nothing in it yet'}</p>
      <p className="text-sm text-mute">One order comes from one restaurant.</p>
      <ul className="mt-4 divide-y divide-rim">
        {c.lines.map((l) => (
          <li key={l.dish_id} className="py-3">
            <p className="flex items-center gap-2 font-semibold">
              <Food type={l.type} /> <span className="flex-1">{l.name}</span> <span>{rupees(l.line_total)}</span>
            </p>
            {l.problem && (
              <p role="alert" className="mt-1 text-sm font-semibold">
                {l.problem} Take it out to order.
              </p>
            )}
            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                className={step}
                disabled={g.busy}
                aria-label={`One less ${l.name}`}
                onClick={() => set(l.dish_id, l.quantity - 1, l.name)}
              >
                −
              </button>
              <span aria-label="Quantity">{l.quantity}</span>
              <button
                type="button"
                className={step}
                disabled={g.busy}
                aria-label={`One more ${l.name}`}
                onClick={() => set(l.dish_id, l.quantity + 1, l.name)}
              >
                +
              </button>
            </div>
          </li>
        ))}
      </ul>
      {c.lines.length > 0 && (
        <div className="mt-4 border-t border-rim pt-4">
          <p className="flex justify-between font-head text-3xl font-bold">
            <span>Total</span> <span>{rupees(c.total)}</span>
          </p>
          <p className="text-mute">About {c.eta_min} min</p>
          <button
            type="button"
            disabled={g.busy}
            onClick={() => g.press({ action: 'preview' }, 'Review my order')}
            className="mt-4 w-full rounded bg-mango py-3 font-head text-xl font-bold text-ink disabled:opacity-40"
          >
            Review order
          </button>
          <p className="mt-2 text-sm text-mute">
            {guest
              ? 'You can check the price and time now. Log in to place the order.'
              : 'Nothing is ordered until you say yes on the next card.'}
          </p>
        </div>
      )}
      <Share dishes={c.lines.map((l) => `${l.quantity} × ${l.name}`)} place={c.restaurant?.name} total={c.total} />
    </aside>
  )
}
