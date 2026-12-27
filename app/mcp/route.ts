import { handle } from '@/mcp/handler'

export const maxDuration = 60

// the token is in a header, not a cookie, so any website may connect
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, DELETE, OPTIONS',
  'access-control-allow-headers': '*, authorization',
  'access-control-expose-headers': 'www-authenticate, mcp-session-id, mcp-protocol-version',
}
async function run(req: Request): Promise<Response> {
  const r = await handle(req)
  const h = new Headers(r.headers)
  Object.entries(CORS).forEach(([k, v]) => h.set(k, v))
  return new Response(r.body, { status: r.status, headers: h })
}

export { run as DELETE, run as GET, run as POST }
export const OPTIONS = () => new Response(null, { status: 204, headers: CORS })
