'use client'
import { City } from './city'
import { useEffect, useRef, useState } from 'react'
import { rupees } from './api'
import { Cart } from './cart'
import { Feed } from './feed'
import { Header } from './shell'
import { useCities } from './use-cities'
import { useGenie } from './use-genie'
import { Ideas } from './ideas'
import { Joke } from './joke'
import { Hear, Mic, useVoice } from './mic'

const TRY = ['Spicy paneer under 300', 'Dinner in 30 minutes', 'I am Jain, what can I eat?', 'Kuch teekha khilao']

export function Genie() {
  const g = useGenie()
  const [text, setText] = useState('')
  const cities = useCities()
  const voice = useVoice()
  const [note, setNote] = useState('')
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (g.turns.length) end.current?.scrollIntoView({ block: 'end' })
  }, [g.turns])

  const asking = g.turns.at(-1)?.events.some((e) => e.type === 'preview')

  const reply = (g.turns.at(-1)?.events ?? []).flatMap((e) => (e.type === 'text' ? [e.text] : [])).join('')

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
                Say what you want, your price and your time. Say what you cannot eat. Log in when you are ready to
                order.
              </p>
              <Joke />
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
              <Ideas city={g.city || cities[0] || ''} busy={g.busy} go={go} />
              {cities.length > 0 && !g.fixed && (
                <City list={cities} value={g.city || cities[0] || ''} pick={g.setCity} />
              )}
            </>
          ) : (
            <Feed turns={g.turns} g={g} />
          )}
          {voice && reply && !g.busy && <Hear text={reply} fail={setNote} />}
          {note && (
            <p role="alert" className="mt-2 border-l-4 border-chilli pl-3">
              {note}
            </p>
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
          {voice && <Mic heard={setText} fail={setNote} />}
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
