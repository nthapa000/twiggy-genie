'use client'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Choose, Field, Main } from './fields'
import { useCities } from './use-cities'

// moves a token to another city, so the app using it needs no new setup
export function Retoken() {
  const [note, setNote] = useState('')
  const cities = useCities()

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setNote('Saving')
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    const r = await fetch('/api/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${f.token?.trim()}` },
      body: JSON.stringify({ city: f.city }),
    }).catch(() => null)
    const j = (await r?.json().catch(() => null)) as { user?: { city: string }; message?: string } | null
    setNote(
      j?.user
        ? `Saved. This token now orders in ${j.user.city}. Empty the cart if it has dishes from the old city.`
        : (j?.message ?? 'That did not work. Check the token and try again.'),
    )
  }

  return (
    <details className="border-b border-line py-3">
      <summary className="cursor-pointer font-head text-xl font-semibold">Already set up? Change the city</summary>
      <p className="mt-2">Paste the token from your app. You need no new token and no restart.</p>
      <form onSubmit={save} className="mt-3 space-y-3">
        <Field label="Your token" name="token" required autoComplete="off" />
        <Choose label="New city" name="city">
          {cities.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Choose>
        <Main>Save the city</Main>
        <p role="status">{note}</p>
      </form>
    </details>
  )
}
