import { search } from '@/svc/catalog'
import { api } from '@/svc/http'

// a web address can only carry text, so a list comes as "peanut,soy"
export const GET = api(async ({ db, u, body }) => {
  const q = body as { avoid_allergens?: string }
  return search(db, u, q.avoid_allergens ? { ...q, avoid_allergens: q.avoid_allergens.split(',') } : q)
})
