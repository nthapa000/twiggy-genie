import { describe, expect, test } from 'vitest'
import { db, person } from '../kit'
import { slotAt } from '@/core/mood'
import { search } from '@/svc/catalog'
import { today, weather } from '@/svc/weather'

const at = { lat: 12.9, lng: 77.6 }
const reply = (current: object) => async () => Response.json({ current })
const broken = async () => {
  throw new Error('down')
}

describe('weather', () => {
  test('rain and heat are read from the reply', async () => {
    const w = await weather('A', at, reply({ temperature_2m: 24, precipitation: 1.2 }))
    expect(w).toEqual({ temp: 24, rain: true })
  })
  test('a failed or strange reply gives nothing, never an error', async () => {
    expect(await weather('B', at, broken)).toBeNull()
    expect(await weather('C', at, reply({}))).toBeNull()
    expect(await weather('D', at, async () => new Response('no', { status: 500 }))).toBeNull()
  })
  test('one city is asked once in fifteen minutes', async () => {
    let calls = 0
    const get = async () => (calls++, Response.json({ current: { temperature_2m: 30, precipitation: 0 } }))
    await weather('E', at, get, 0)
    await weather('E', at, get, 60_000)
    await weather('E', at, get, 16 * 60_000)
    expect(calls).toBe(2)
  })
  test('the city gets ideas even with no weather', async () => {
    const r = await today(db, 'Bengaluru', broken)
    expect(r.weather).toBeNull()
    expect(r.ideas.length).toBeGreaterThan(0)
  })
  test('only ideas that find something in this city are offered', async () => {
    const u = await person()
    // seen while testing: no open kitchen in Bengaluru had biryani
    for (const hour of ['03', '07', '10', '14', '19']) {
      const r = await today(db, 'Bengaluru', broken, new Date(`2026-12-27T${hour}:00:00Z`))
      for (const i of r.ideas)
        expect((await search(db, u, { query: i.query })).restaurants.length, i.query).toBeGreaterThan(0)
    }
    expect(slotAt(new Date('2026-12-27T03:00:00Z'))).toBe('breakfast')
  })
})
