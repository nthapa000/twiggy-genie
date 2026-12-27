'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { call } from './api'
import { Choose, DIETS, Field, Main } from './fields'
import { useCities } from './use-cities'

type Me = {
  name: string
  diet: string
  allergens: string[]
  budget: number | null
  city: string
  line: string
  guest: boolean
}
type Usual = { dish_id: string; name: string; place: string; times: number }

export function Profile() {
  const [me, setMe] = useState<Me | null>(null)
  const [usual, setUsual] = useState<Usual[]>([])
  const [note, setNote] = useState('')
  const [out, setOut] = useState(false)
  const cities = useCities()

  useEffect(() => {
    call<{ user: Me }>('/api/me')
      .then((r) => setMe(r.user))
      .catch(() => setOut(true))
    call<{ usuals: Usual[] }>('/api/me/usual')
      .then((r) => setUsual(r.usuals))
      .catch(() => {})
  }, [])

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    const { budget, line, ...rest } = f
    // an unchanged street is left out, so a move to a new city gets a new one
    const body = { ...rest, budget: budget || null, ...(line !== me?.line ? { line } : {}) }
    try {
      setMe((await call<{ user: Me }>('/api/me', 'PATCH', body)).user)
      setNote('Saved.')
    } catch (x) {
      setNote((x as Error).message)
    }
  }
  async function leave() {
    await call('/api/auth/logout', 'POST').catch(() => {})
    window.location.assign('/')
  }

  if (out)
    return (
      <p>
        <Link href="/signup" className="underline">
          Make an account
        </Link>{' '}
        or{' '}
        <Link href="/login" className="underline">
          log in
        </Link>{' '}
        to keep your food rules.
      </p>
    )
  if (!me || !cities.length) return <p className="text-soft">Loading…</p>
  return (
    <>
      {me.guest && (
        <p className="mb-4">
          You are a guest.{' '}
          <Link href="/signup" className="underline">
            Make an account
          </Link>{' '}
          to keep this, or{' '}
          <Link href="/login" className="underline">
            log in
          </Link>{' '}
          if you have one.
        </p>
      )}
      <form onSubmit={save} key={`${me.city}${me.line}`} className="space-y-4">
        <Field label="Name" name="name" defaultValue={me.name} />
        <Choose label="Diet" name="diet" value={me.diet}>
          {DIETS}
        </Choose>
        <Field label="Allergies, with commas" name="allergens" defaultValue={me.allergens.join(', ')} />
        <Choose label="City" name="city" value={me.city}>
          {cities.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Choose>
        <Field label="Address" name="line" defaultValue={me.line} />
        <Field
          label="Budget for one order, in rupees"
          name="budget"
          type="number"
          min={1}
          defaultValue={me.budget ?? ''}
        />
        <Main>Save</Main>
        <p role="status">{note}</p>
      </form>
      <section className="mt-8">
        <h2 className="font-head text-2xl font-bold">Your usual</h2>
        {usual.length ? (
          <>
            <ul>
              {usual.map((u) => (
                <li key={u.dish_id}>
                  {u.name} from {u.place}, {u.times} times
                </li>
              ))}
            </ul>
            <button
              type="button"
              className="mt-2 underline"
              onClick={() => call('/api/me/usual', 'DELETE').then(() => setUsual([]))}
            >
              Forget my usual
            </button>
          </>
        ) : (
          <p className="text-soft">A dish you order twice shows up here. Nothing else is remembered.</p>
        )}
      </section>
      <button type="button" onClick={leave} className="mt-8 underline">
        Log out
      </button>
    </>
  )
}
