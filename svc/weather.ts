import { ideas, slotAt } from '@/core/mood'
import type { Weather } from '@/core/mood'
import type { Db } from '@/db/client'
import { menus } from './catalog'
import { fit } from '@/core/find'
import { read } from '@/core/read'

type Get = (url: string, init?: RequestInit) => Promise<Response>
type Kept = { till: number; w: Weather }

// one answer per city for a while, so a busy page does not keep asking
const KEEP = 15 * 60_000
const WAIT = 1500
const kept = new Map<string, Kept>()

// Open-Meteo needs no key. A slow or broken reply means no weather, never an error
export async function weather(
  city: string,
  at: { lat: number; lng: number },
  get: Get = fetch,
  now = Date.now(),
): Promise<Weather | null> {
  const old = kept.get(city)
  if (old && old.till > now) return old.w
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${at.lat}&longitude=${at.lng}&current=temperature_2m,precipitation`
    const r = await get(url, { signal: AbortSignal.timeout(WAIT) })
    if (!r.ok) return null
    const c = ((await r.json()) as { current?: { temperature_2m?: unknown; precipitation?: unknown } }).current
    if (typeof c?.temperature_2m !== 'number') return null
    const w = { temp: c.temperature_2m, rain: Number(c.precipitation) > 0 }
    kept.set(city, { till: now + KEEP, w })
    return w
  } catch {
    return null
  }
}

// what to suggest in this city right now
export async function today(db: Db, city: string, get: Get = fetch, now = new Date()) {
  const here = (await menus(db)).filter((m) => m.place.city === city)
  const place = here[0]?.place
  const w = place ? await weather(city, place, get, now.getTime()) : null
  // only offer what an open kitchen here actually has
  const served = (query: string) => {
    const { words, minSpice = 0 } = read(query)
    return here.some((m) => m.place.open && m.dishes.some((d) => d.spice >= minSpice && fit(words, d, m.place) === 1))
  }
  return {
    weather: w,
    ideas: ideas(slotAt(now), w)
      .filter((i) => served(i.query))
      .slice(0, 4),
  }
}
