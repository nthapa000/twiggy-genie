import { z } from 'zod'
import { reply } from '@/genie/http'
import { choices } from '@/genie/models'
import { api, cookieOf } from '@/svc/http'
import { parse } from '@/svc/oops'

export const maxDuration = 60
const body = z.object({
  text: z.string().trim().min(1).max(500),
  chat: z.string().max(40).optional(),
  city: z.string().max(40).optional(),
})

export const POST = api(({ db, req, body: b }) => reply(db, req, cookieOf(req), parse(body, b), choices()), {
  open: true,
  max: ['say', 30, 60],
})
