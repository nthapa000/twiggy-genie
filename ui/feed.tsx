'use client'
import Link from 'next/link'
import type { Event, Plate } from '@/genie/events'
import { rupees } from './api'
import { useGuest } from './signin'
import { Food, Mark } from './mark'
import { Track } from './track'
import type { Genie, Turn } from './use-genie'

type Of<T extends Event['type']> = Extract<Event, { type: T }>
const HEAT = ['', 'mild', 'medium', 'hot', 'very hot', 'very hot']

function Plates({ list, g }: { list: Plate[]; g: Genie }) {
  return (
    <ul className="divide-y divide-line border-b border-line">
      {list.map((p) => (
        <li key={p.dish_id} className="flex items-center gap-3 py-3">
          <Food type={p.type} />
          <div className="min-w-0 flex-1">
            <p className="font-head text-xl leading-tight font-semibold">{p.name}</p>
            <p className="text-sm text-soft">
              {[p.place, p.eta ? `${p.eta} min` : '', HEAT[p.spice]].filter(Boolean).join(' · ')}
            </p>
          </div>
          <p className="font-head text-xl font-bold">{rupees(p.price)}</p>
          <button
            type="button"
            disabled={g.busy}
            onClick={() => g.press({ action: 'add', dish_id: p.dish_id }, `Add ${p.name}`)}
            className="rounded border-2 border-ink px-3 py-1 font-semibold disabled:opacity-40"
            aria-label={`Add ${p.name} from ${p.place}`}
          >
            Add
          </button>
        </li>
      ))}
    </ul>
  )
}

// the only way to place from the screen. Every number on it came from the database
function Card({ c, g, live }: { c: Of<'preview'>; g: Genie; live: boolean }) {
  const { guest } = useGuest()
  return (
    <section aria-label="Order to confirm" className="rounded-lg border-2 border-ink bg-white p-4">
      <p className="font-head text-2xl font-bold">{c.second ? 'Please check once more' : `From ${c.restaurant}`}</p>
      <ul className="mt-2">
        {c.lines.map((l) => (
          <li key={l.dish_id} className="flex items-center gap-2">
            <Food type={l.type} />
            <span className="flex-1">
              {l.quantity} × {l.name}
            </span>
            <span>{rupees(l.line_total)}</span>
          </li>
        ))}
      </ul>
      <ul className="mt-3 text-sm">
        {c.checks.map((x) => (
          <li key={x} className="flex items-center gap-2">
            <Mark s={x.includes('not checked') ? 'wait' : 'ok'} /> {x}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-soft">
        To {c.deliver_to}, about {c.eta_min} min
      </p>
      {live && guest ? (
        <Link href="/login" className="mt-3 block w-full rounded bg-mango py-3 text-center font-head text-xl font-bold">
          Log in to place {rupees(c.total)}
        </Link>
      ) : live ? (
        <button
          type="button"
          disabled={g.busy}
          onClick={() => g.yes(c.id)}
          className="mt-3 w-full rounded bg-mango py-3 font-head text-xl font-bold disabled:opacity-40"
        >
          {c.second ? 'Yes, I am sure. Place' : 'Yes, place'} {rupees(c.total)}
        </button>
      ) : (
        <p className="mt-3 text-sm text-soft">This card is closed.</p>
      )}
    </section>
  )
}

function One({ e, g, live }: { e: Event; g: Genie; live: boolean }) {
  switch (e.type) {
    case 'trace':
      return (
        <p className="flex items-center gap-2 border-l-2 border-dashed border-mute pl-3 text-sm text-soft">
          {!e.ok && <Mark s="no" />}
          {e.text}
        </p>
      )
    case 'text':
      return <p className="text-lg whitespace-pre-wrap">{e.text}</p>
    case 'plates':
      return <Plates list={e.plates} g={g} />
    case 'preview':
      return <Card c={e} g={g} live={live} />
    case 'order':
      return <Track id={e.order_id} />
    case 'ask':
      return (
        <div>
          <p className="text-lg font-semibold">{e.question}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {e.options.map((o) => (
              <button
                key={o}
                type="button"
                disabled={g.busy}
                onClick={() => g.say(o)}
                className="rounded-full border border-ink px-4 py-1"
              >
                {o}
              </button>
            ))}
          </div>
        </div>
      )
    case 'swap':
      return (
        <div>
          <p>{e.text}</p>
          <button
            type="button"
            disabled={g.busy || !live}
            onClick={() => g.press({ action: 'add', dish_id: e.dish_id, replace: true }, 'Start a new cart')}
            className="mt-2 rounded border-2 border-ink px-4 py-1 font-semibold disabled:opacity-40"
          >
            Empty the cart and add this
          </button>
        </div>
      )
    default:
      return null
  }
}

export function Feed({ turns, g }: { turns: Turn[]; g: Genie }) {
  return (
    <ol className="space-y-8">
      {turns.map((t, i) => (
        <li key={t.id} className="space-y-3">
          <p className="font-head text-3xl leading-tight font-bold text-balance">{t.you}</p>
          {t.events.map((e, k) => (
            // a card can be pressed only while it is the newest thing said
            <One key={k} e={e} g={g} live={i === turns.length - 1} />
          ))}
        </li>
      ))}
    </ol>
  )
}
