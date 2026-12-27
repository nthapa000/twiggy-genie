import type { Spot } from './types'

// a straight line is shorter than the road
const ROAD = 1.3
// a scooter in city traffic, km per hour. Our own guess, the data gives no formula
const SPEED = 25
const rad = (d: number) => (d * Math.PI) / 180

// distance over the earth's surface
export function km(a: Spot, b: Spot): number {
  const x = Math.sin(rad(b.lat - a.lat) / 2) ** 2
  const y = Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(x + y))
}

export const travel = (d: number) => Math.ceil(((d * ROAD) / SPEED) * 60)

// a kitchen cooks in parallel, so only the slowest dish counts
export const cartEta = (dishes: { prep: number }[], d: number) => Math.max(0, ...dishes.map((x) => x.prep)) + travel(d)

// the middle of a set of places, used when we only know the city
export const mid = (p: Spot[]): Spot => ({
  lat: p.reduce((s, x) => s + x.lat, 0) / p.length,
  lng: p.reduce((s, x) => s + x.lng, 0) / p.length,
})
