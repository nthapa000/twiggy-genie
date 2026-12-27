import { menus } from '@/svc/catalog'
import { api } from '@/svc/http'

// where we deliver, taken from the restaurant data
export const GET = api(
  async ({ db }) => ({ cities: [...new Set((await menus(db)).map((m) => m.place.city))].sort() }),
  {
    open: true,
  },
)
