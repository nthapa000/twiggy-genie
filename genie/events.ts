// everything the screen can be told, one JSON line each
type Food = 'veg' | 'egg' | 'nonveg'
export type Plate = {
  dish_id: string
  name: string
  price: number
  spice: number
  place: string
  eta?: number
  type: Food
}
export type Line = {
  dish_id: string
  name: string
  price: number
  quantity: number
  line_total: number
  type: Food
  problem?: string
}
export type CartView = {
  restaurant: { id: string; name: string } | null
  lines: Line[]
  total: number
  eta_min: number
}

export type Event =
  | { type: 'start'; chat: string }
  | { type: 'trace'; text: string; ok: boolean }
  | { type: 'text'; text: string }
  | { type: 'plates'; plates: Plate[] }
  | { type: 'cart'; cart: CartView }
  | {
      type: 'preview'
      id: string
      total: number
      eta_min: number
      restaurant: string
      lines: Line[]
      deliver_to: string
      checks: string[]
      second: boolean
    }
  | { type: 'ask'; question: string; options: string[] }
  // what answering cost, for the evals
  | { type: 'done'; model: string; tokIn: number; tokOut: number; tools: number }
  // the dish is from another kitchen, so the cart must be emptied first
  | { type: 'swap'; dish_id: string; text: string }
  | { type: 'order'; order_id: string; status: string; total: number; eta_min: number; restaurant: string }
