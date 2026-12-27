'use client'
import { useEffect, useRef, useState } from 'react'
import { rupees } from './api'
import { Cart } from './cart'
import { Feed } from './feed'
import { Header } from './shell'
import { useCities } from './use-cities'
import { useGenie } from './use-genie'

const TRY = ['Spicy paneer under 300', 'Dinner in 30 minutes', 'I am Jain, what can I eat?', 'Kuch teekha khilao']

export function Genie() {
  const g = useGenie()
  const [text, setText] = useState('')
  const cities = useCities()
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (g.turns.length) end.current?.scrollIntoView({ block: 'end' })
  }, [g.turns])

  const asking = g.turns.at(-1)?.events.some((e) => e.type === 'preview')

  function go(t: string) {
    if (!t.trim() || g.busy) return
    setText('')
    g.say(t.trim())
  }

  return (
    <div className="lg:grid lg:grid-cols-[1fr_22rem]">
      <div className="flex min-h-dvh min-w-0 flex-col">
        <Header at="/" />
        <main className="w-full max-w-3xl flex-1 px-5 py-8">
          {g.turns.length === 0 ? (
            <>
              <h1 className="font-head text-5xl leading-none font-bold text-balance">
                Order food by saying it. See proof that it is safe.
              </h1>
              <p className="mt-4 text-lg text-soft">
                Say what you want, your price and your time. Say what you cannot eat. No account needed.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                {TRY.map((t) => (
                  <button
                    key={t}
                    type="button"
                    disabled={g.busy}
                    onClick={() => go(t)}
                    className="rounded-full border border-ink px-4 py-1.5"
                  >
                    {t}
                  </button>
                ))}
              </div>
              {cities.length > 0 && (
                <label className="mt-6 block">
                  Deliver in{' '}
                  <select
                    value={g.city}
                    onChange={(e) => g.setCity(e.target.value)}
                    className="rounded border border-line bg-white px-2 py-1"
                  >
                    <option value="">{cities[0]}</option>
                    {cities.slice(1).map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
              )}
            </>
          ) : (
            <Feed turns={g.turns} g={g} />
          )}
          <p role="status" className="mt-4 text-soft">
            {g.busy ? 'Looking through the menus…' : ''}
          </p>
          {g.error && (
            <p role="alert" className="mt-2 border-l-4 border-chilli pl-3">
              {g.error}
            </p>
          )}
          <div ref={end} />
        </main>
        {/* hidden while a yes card is up, so it never covers the button */}
        {g.cart.lines.length > 0 && !asking && (
          <a href="#cart" className="sticky bottom-20 bg-deep px-5 py-2 text-page lg:hidden">
            Cart: {rupees(g.cart.total)}. See it
          </a>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            go(text)
          }}
          className="sticky bottom-0 flex gap-3 border-t border-line bg-white px-5 py-4"
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={500}
            aria-label="What would you like to eat?"
            placeholder="What would you like to eat?"
            className="min-w-0 flex-1 bg-transparent text-lg"
          />
          <button
            type="submit"
            disabled={g.busy || !text.trim()}
            className="rounded bg-ink px-5 py-2 font-semibold text-page disabled:opacity-40"
          >
            Send
          </button>
        </form>
      </div>
      <div id="cart">
        <Cart g={g} />
      </div>
    </div>
  )
}
