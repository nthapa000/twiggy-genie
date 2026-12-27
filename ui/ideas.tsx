'use client'
import { useEffect, useState } from 'react'
import type { Idea, Weather } from '@/core/mood'
import { call } from './api'

type Props = { city: string; busy: boolean; go: (text: string) => void }
type Today = { weather: Weather | null; ideas: Idea[] }

// what suits this hour and this weather. Nothing is shown if it cannot be fetched
export function Ideas({ city, busy, go }: Props) {
  const [day, setDay] = useState<Today>()

  useEffect(() => {
    if (!city) return
    let gone = false
    call<Today>(`/api/ideas?city=${encodeURIComponent(city)}`)
      .then((r) => {
        if (!gone) setDay(r)
      })
      .catch(() => {})
    return () => {
      gone = true
    }
  }, [city])

  const first = day?.ideas[0]
  if (!day || !first) return null
  return (
    <section className="mt-6" aria-label="Suggestions for now">
      <p className="text-soft">
        {first.why}
        {day.weather ? `, ${Math.round(day.weather.temp)}°C in ${city}` : ''}. Try:
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {day.ideas.map((i) => (
          <button
            key={i.label}
            type="button"
            disabled={busy}
            onClick={() => go(`Show me ${i.query}`)}
            className="rounded-full border border-line bg-white px-4 py-1.5 hover:border-ink"
          >
            {i.label}
          </button>
        ))}
      </div>
    </section>
  )
}
