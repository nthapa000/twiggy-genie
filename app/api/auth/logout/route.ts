import { logout } from '@/svc/auth'
import { api, setCookie } from '@/svc/http'

export const POST = api(async ({ db, token }) => {
  await logout(db, token)
  return Response.json({ ok: true }, { headers: setCookie('', 0) })
})
