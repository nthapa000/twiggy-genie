import type { McpServer } from '@modelcontextprotocol/server'
import { z } from 'zod'
import { db } from '@/db/client'
import type { Db } from '@/db/client'
import type { User } from '@/svc/auth'
import { put, putIn, view } from '@/svc/cart'
import { menuIn, menuOf, search, searchIn } from '@/svc/catalog'
import { hit } from '@/svc/limit'
import { Oops, parse } from '@/svc/oops'
import { cancel, place, preview, track } from '@/svc/order'
import { forgiving, outs } from './shapes'

type Tool = {
  name: string
  title: string
  about: string
  input: z.ZodObject
  output: z.ZodObject
  // read: changes nothing. danger: clients should ask the person first
  kind: 'read' | 'change' | 'danger'
  run: (db: Db, u: User, a: Record<string, unknown>) => Promise<object>
}
const none = z.object({})
const oid = z.string().max(60)

export const TOOLS: Tool[] = [
  {
    name: 'search_restaurants',
    title: 'Find food',
    about:
      "Find open restaurants in the person's city with dishes that fit a wish. Dishes that break the person's saved diet or allergens are already removed. Use max_price for the price of one dish and max_eta_min for minutes to the door. If exact is false, say there is no exact match.",
    input: searchIn,
    output: outs.search,
    kind: 'read',
    run: search,
  },
  {
    name: 'get_menu',
    title: 'See a menu',
    about:
      'The safe dishes of one restaurant, with how many were hidden and why. Set include_blocked to see the reasons.',
    input: menuIn,
    output: outs.menu,
    kind: 'read',
    run: menuOf,
  },
  {
    name: 'add_to_cart',
    title: 'Change the cart',
    about:
      'Add a dish by dish_id. mode "add" adds to what is there. mode "set" sets the exact quantity, and quantity 0 removes the dish, so use it for "make it two" and for swaps. Pass diet or avoid_allergens when the person mentions a new rule in chat. They can only make the rules stricter.',
    input: putIn,
    output: outs.cart,
    kind: 'change',
    run: put,
  },
  {
    name: 'view_cart',
    title: 'See the cart',
    about: 'What is in the cart now, the total in rupees, and the delivery time.',
    input: none,
    output: outs.cart,
    kind: 'read',
    run: view,
  },
  {
    name: 'preview_order',
    title: 'Preview the order',
    about:
      'Check the whole order again and get a confirmation_id that is valid for 10 minutes. Always show the dishes, total and time to the person and wait for a clear yes. Any change to the cart makes the id useless.',
    input: none,
    output: outs.preview,
    kind: 'change',
    run: (d, u) => preview(d, u),
  },
  {
    name: 'place_order',
    title: 'Place the order',
    about:
      'Place the previewed order. Only call this after the person said yes to the preview. Needs the confirmation_id from preview_order. If placed is false, nothing was ordered: tell the person the reason, ask again, and use the new confirmation_id.',
    input: z.object({ confirmation_id: oid.describe('from preview_order') }),
    output: outs.place,
    kind: 'danger',
    run: (d, u, a) => place(d, u, String(a.confirmation_id)),
  },
  {
    name: 'track_order',
    title: 'Track an order',
    about: 'The stage of an order, from PLACED to DELIVERED. Without order_id it shows the latest order.',
    input: z.object({ order_id: oid.optional() }),
    output: outs.track,
    kind: 'read',
    run: (d, u, a) => track(d, u, a.order_id as string | undefined),
  },
  {
    name: 'cancel_order',
    title: 'Cancel an order',
    about: 'Cancel an order before the kitchen starts cooking. Ask the person first, it cannot be undone.',
    input: z.object({ order_id: oid }),
    output: outs.track,
    kind: 'danger',
    run: (d, u, a) => cancel(d, u, String(a.order_id)),
  },
]

const pack = (o: object, isError = false) => ({
  isError,
  content: [{ type: 'text' as const, text: JSON.stringify(o) }],
  structuredContent: o as Record<string, unknown>,
})

// runs one tool for one person. A refusal is a normal reply with ok false
export async function call(t: Tool, u: User, a: Record<string, unknown>) {
  try {
    const d = await db()
    await hit(d, `mcp:${u.id}`, 240, 60)
    const r: { ok?: boolean } = { ok: true, ...(await t.run(d, u, parse(t.input, a))) }
    return pack(r, r.ok === false)
  } catch (e) {
    if (e instanceof Oops) return pack({ ok: false, code: e.code, message: e.message, next: e.next, ...e.extra }, true)
    console.error(t.name, e)
    return pack(
      {
        ok: false,
        code: 'BROKEN',
        message: 'Something broke on our side.',
        next: 'Try once more. If it fails again, tell the person.',
      },
      true,
    )
  }
}

export function register(s: McpServer) {
  for (const t of TOOLS) {
    s.registerTool(
      t.name,
      {
        title: t.title,
        description: t.about,
        inputSchema: forgiving(t.input),
        outputSchema: t.output,
        annotations: {
          readOnlyHint: t.kind === 'read',
          destructiveHint: t.kind === 'danger',
          idempotentHint: t.kind === 'read',
          openWorldHint: false,
        },
      },
      async (a, ctx) => call(t, ctx.http?.authInfo?.extra?.user as User, a as Record<string, unknown>),
    )
  }
}
