import { search } from '@/svc/catalog'
import { api } from '@/svc/http'

export const GET = api(async ({ db, u, body }) => search(db, u, body))
