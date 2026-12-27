import { api } from '@/svc/http'
import { forget, usuals } from '@/svc/memory'

export const GET = api(async ({ db, u }) => ({ usuals: await usuals(db, u) }))
export const DELETE = api(async ({ db, u }) => {
  await forget(db, u.id)
  return { usuals: [] }
})
