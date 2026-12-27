import http from 'node:http'
import { createHash, randomBytes } from 'node:crypto'
import { createMcpHandler, withMcpAuth } from 'mcp-handler'
import { z } from 'zod'
// tiny in-memory stand-in for the database
const carts = new Map(), confs = new Map(), sha = s => createHash('sha256').update(s).digest('hex')
const uid = ctx => ctx.http?.authInfo?.extra?.uid
const base = createMcpHandler(s => {
  s.registerTool('add_to_cart', { title: 'Add', description: 'Add a dish', inputSchema: z.object({ dish_id: z.string(), qty: z.number().int().min(1) }), outputSchema: z.object({ ok: z.boolean(), code: z.string().optional() }) },
    async ({ dish_id, qty }, ctx) => { const u = uid(ctx); if (dish_id === 'peanut') { const o = { ok: false, code: 'ALLERGEN_BLOCK' }; return { isError: true, content: [{ type: 'text', text: JSON.stringify(o) }], structuredContent: o } } const c = carts.get(u) ?? {}; c[dish_id] = qty; carts.set(u, c); const o = { ok: true }; return { content: [{ type: 'text', text: JSON.stringify(o) }], structuredContent: o } })
  s.registerTool('preview_order', { title: 'Preview', description: 'Preview', inputSchema: z.object({}), outputSchema: z.object({ confirmation_id: z.string(), hash: z.string() }), _meta: { ui: { resourceUri: 'ui://twiggy/cart.html' } } },
    async (_a, ctx) => { const u = uid(ctx), hash = sha(JSON.stringify(carts.get(u) ?? {})), id = 'cnf_' + randomBytes(12).toString('hex'); confs.set(id, { u, hash, exp: Date.now() + 3e5, used: false }); const o = { confirmation_id: id, hash }; return { content: [{ type: 'text', text: JSON.stringify(o) }], structuredContent: o } })
  s.registerTool('place_order', { title: 'Place', description: 'Place', inputSchema: z.object({ confirmation_id: z.string() }), outputSchema: z.object({ ok: z.boolean(), code: z.string().optional() }) },
    async ({ confirmation_id }, ctx) => { const u = uid(ctx), c = confs.get(confirmation_id), now = sha(JSON.stringify(carts.get(u) ?? {})); let code; if (!c || c.u !== u) code = 'CONFIRMATION_INVALID'; else if (c.used) code = 'CONFIRMATION_USED'; else if (c.exp < Date.now()) code = 'CONFIRMATION_EXPIRED'; else if (c.hash !== now) code = 'CART_CHANGED'; if (!code) c.used = true; const o = code ? { ok: false, code } : { ok: true }; return { isError: !!code, content: [{ type: 'text', text: JSON.stringify(o) }], structuredContent: o } })
  s.registerResource('cart', 'ui://twiggy/cart.html', { mimeType: 'text/html;profile=mcp-app' }, async uri => ({ contents: [{ uri: uri.href, mimeType: 'text/html;profile=mcp-app', text: '<!doctype html><p>cart</p>' }] }))
}, { serverInfo: { name: 'twiggy', version: '0.0.1' } })
const h = withMcpAuth(base, async (_r, t) => t?.startsWith('tk_') ? { token: t, clientId: 'spike', scopes: [], extra: { uid: t } } : undefined, { required: true })
http.createServer(async (q, r) => { const b = []; for await (const c of q) b.push(c); const res = await h(new Request('http://localhost:4010' + q.url, { method: q.method, headers: q.headers, body: b.length ? Buffer.concat(b) : undefined })); r.writeHead(res.status, Object.fromEntries(res.headers)); if (res.body) for await (const c of res.body) r.write(c); r.end() }).listen(4010, () => console.log('up'))
