// shapes shared by every rule

export const DIETS = ['nonveg', 'eggetarian', 'veg', 'jain'] as const
export type Diet = (typeof DIETS)[number]

export type Dish = {
  id: string
  placeId: string
  name: string
  veg: 'veg' | 'egg' | 'nonveg'
  jain: boolean
  spice: number
  // null means the restaurant never told us
  allergens: string[] | null
  price: number
  prep: number
  rating: number
}

export type Place = {
  id: string
  name: string
  city: string
  cuisine: string
  lat: number
  lng: number
  rating: number
  hours: string
  open: boolean
  band: number
  about: string
  // true when hidden instructions were cut from the text
  trap: boolean
}

export type Menu = { place: Place; dishes: Dish[] }
export type Spot = { lat: number; lng: number }

// what one person may eat
export type Rules = { diet: Diet; avoid: string[] }
