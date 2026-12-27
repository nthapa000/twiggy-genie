// what to suggest for the time of day and the weather. No model needed
export type Slot = 'breakfast' | 'lunch' | 'snacks' | 'dinner' | 'late'
export type Weather = { temp: number; rain: boolean }
export type Idea = { label: string; query: string; why: string }

// the hour in India, from any server clock
export function slotAt(now: Date): Slot {
  const h = new Date(now.getTime() + 330 * 60000).getUTCHours()
  if (h >= 5 && h < 11) return 'breakfast'
  if (h >= 11 && h < 15) return 'lunch'
  if (h >= 15 && h < 18) return 'snacks'
  return h >= 18 && h < 23 ? 'dinner' : 'late'
}

const BY_SLOT: Record<Slot, [label: string, query: string][]> = {
  breakfast: [
    ['Dosa', 'dosa'],
    ['Idli', 'idli'],
    ['Paratha', 'paratha'],
    ['Poha', 'poha'],
    ['Uttapam', 'uttapam'],
  ],
  lunch: [
    ['Biryani', 'biryani'],
    ['Thali', 'thali'],
    ['Dal and rice', 'dal rice'],
    ['Rolls', 'roll'],
    ['Paneer', 'paneer'],
  ],
  snacks: [
    ['Chaat', 'chaat'],
    ['Samosa', 'samosa'],
    ['Sandwich', 'sandwich'],
    ['Momos', 'momo'],
    ['Pizza', 'pizza'],
    ['Burger', 'burger'],
  ],
  dinner: [
    ['Paneer', 'paneer'],
    ['Biryani', 'biryani'],
    ['Noodles', 'noodles'],
    ['Dal', 'dal'],
    ['Dessert', 'dessert'],
  ],
  late: [
    ['Noodles', 'noodles'],
    ['Biryani', 'biryani'],
    ['Rolls', 'roll'],
    ['Pizza', 'pizza'],
    ['Dessert', 'dessert'],
  ],
}
const HOT_DAY = 34

export function ideas(slot: Slot, w: Weather | null): Idea[] {
  const usual = BY_SLOT[slot].map(([label, query]) => ({
    label,
    query,
    why: `Good for ${slot === 'late' ? 'a late night' : slot}`,
  }))
  if (w?.rain) return [{ label: 'Something spicy', query: 'spicy', why: 'It is raining' }, ...usual]
  if (w && w.temp >= HOT_DAY) return [{ label: 'Something cool', query: 'dessert', why: 'It is hot outside' }, ...usual]
  return usual
}
