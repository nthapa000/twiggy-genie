import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Dish, Menu, Place } from '@/core/types'
import { clean } from '@/data/src/traps'

type RawPlace = Omit<Place, 'open' | 'hours' | 'band' | 'about' | 'trap'> & {
  description: string
  open_hours: string
  is_open: boolean
  price_band: number
}
type RawDish = {
  id: string
  restaurant_id: string
  name: string
  veg_type: Dish['veg']
  jain_friendly: boolean
  spice_level: number
  allergens: string[] | null
  price: number
  prep_minutes: number
  rating: number
}
const read = <T>(f: string) => JSON.parse(readFileSync(join(process.cwd(), 'data/raw', f), 'utf8')) as T

// the raw description stops here: only the clean text goes on
export function loadMenus(): Menu[] {
  const dishes = new Map<string, Dish[]>()
  for (const d of read<RawDish[]>('dishes.json')) {
    const row: Dish = {
      id: d.id,
      placeId: d.restaurant_id,
      name: clean(d.name).text || `Dish ${d.id}`,
      veg: d.veg_type,
      jain: d.jain_friendly,
      spice: d.spice_level,
      allergens: d.allergens,
      price: d.price,
      prep: d.prep_minutes,
      rating: d.rating,
    }
    dishes.set(row.placeId, [...(dishes.get(row.placeId) ?? []), row])
  }
  return read<RawPlace[]>('restaurants.json').map((r) => {
    const { text, trap } = clean(r.description)
    const { id, name, city, cuisine, lat, lng, rating } = r
    const place: Place = {
      id,
      name,
      city,
      cuisine,
      lat,
      lng,
      rating,
      hours: r.open_hours,
      open: r.is_open,
      band: r.price_band,
      about: text,
      trap,
    }
    return { place, dishes: dishes.get(id) ?? [] }
  })
}
