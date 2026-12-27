import { createHash } from 'node:crypto'
import type { Spot } from './types'

// how long a preview stays valid
export const TTL_MIN = 10

export type Item = { dishId: string; qty: number; price: number; guest: string | null }
// the rules and budget are part of the order: a yes does not cover a new warning
export type Snap = {
  placeId: string
  spot: Spot
  line: string
  lines: Item[]
  diet: string
  avoid: string[]
  budget: number | null
}

// a fingerprint of the exact order. Any change gives a different one
export function print(o: Snap): string {
  const lines = o.lines.map((l) => [l.dishId, l.guest ?? '', l.qty, l.price].join(':')).sort()
  return createHash('sha256')
    .update(JSON.stringify([o.placeId, o.spot.lat, o.spot.lng, o.line, lines, o.diet, [...o.avoid].sort(), o.budget]))
    .digest('hex')
}
