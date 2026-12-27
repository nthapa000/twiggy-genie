import { signup } from '@/svc/auth'
import { api, open, setCookie } from '@/svc/http'

export const POST = api(
  async ({ db, body }) => {
    const { user, token } = await signup(db, body)
    return Response.json({ ok: true, user: open(user) }, { headers: setCookie(token) })
  },
  { open: true, max: ['signup', 20, 3600] },
)
