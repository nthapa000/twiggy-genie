import { put } from '@/svc/cart'
import { api } from '@/svc/http'

export const POST = api(async ({ db, u, body }) => put(db, u, body))
