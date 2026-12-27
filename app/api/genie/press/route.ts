import { z } from 'zod'
import { reply } from '@/genie/http'
import { api, cookieOf } from '@/svc/http'
import { parse } from '@/svc/oops'

export const maxDuration = 60
const body = z.object({
  chat: z.string().max(40).optional(),
  city: z.string().max(40).optional(),
  action: z.enum(['add', 'set', 'preview']),
  dish_id: z.string().max(20).optional(),
  quantity: z.number().int().min(0).max(50).optional(),
  replace: z.boolean().optional(),
})

export const POST = api(
  ({ db, req, body: b }) => {
    const { chat, city, ...press } = parse(body, b)
    return reply(db, req, cookieOf(req), { text: press.action, chat, city, press }, [])
  },
  { open: true, max: ['press', 60, 60] },
)
