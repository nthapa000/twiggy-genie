'use client'
import Link from 'next/link'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { call } from './api'
import { Choose, DIETS, Field, Main } from './fields'
import { useGuest } from './signin'
import { useCities } from './use-cities'

// log in and sign up are the same form with more or fewer fields
export function Account({ join }: { join: boolean }) {
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const cities = useCities()
  // what a guest had set carries into the new account, and they can still change it
  const { me } = useGuest()

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    setNote('')
    const f = Object.fromEntries(new FormData(e.currentTarget))
    if (!f.budget) delete f.budget
    try {
      await call(`/api/auth/${join ? 'signup' : 'login'}`, 'POST', f)
      window.location.assign('/')
    } catch (x) {
      setNote((x as Error).message)
      setBusy(false)
    }
  }

  return (
    <form onSubmit={send} className="space-y-4">
      {join && <Field label="Name" name="name" required autoComplete="name" />}
      <Field label="Email" name="email" type="email" required autoComplete="email" />
      <Field
        label={join ? 'Password, at least 10 letters' : 'Password'}
        name="password"
        type="password"
        required
        minLength={join ? 10 : 1}
        autoComplete={join ? 'new-password' : 'current-password'}
      />
      {join && (
        <div className="space-y-4" key={`${me?.city}${cities.length}`}>
          <Choose label="Diet" name="diet" value={me?.diet}>
            {DIETS}
          </Choose>
          <Field
            label="Allergies, with commas"
            name="allergens"
            placeholder="peanut, dairy"
            defaultValue={me?.allergens.join(', ')}
          />
          <Choose label="City" name="city" value={me?.city}>
            {cities.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Choose>
          <Field
            label="Usual budget for one order, in rupees (optional)"
            name="budget"
            type="number"
            min={1}
            defaultValue={me?.budget ?? ''}
          />
        </div>
      )}
      {note && (
        <p role="alert" className="border-l-4 border-chilli pl-3">
          {note}
        </p>
      )}
      <Main busy={busy}>{join ? 'Make my account' : 'Log in'}</Main>
      <p>
        <Link href={join ? '/login' : '/signup'} className="underline">
          {join ? 'I already have an account' : 'Make an account'}
        </Link>
      </p>
    </form>
  )
}
