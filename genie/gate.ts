import { tighten } from '@/core/guard'
import type { Read } from '@/core/read'
import type { Diet, Rules } from '@/core/types'
import { mayCancel } from '@/core/yes'
import { LABELS } from '@/core/words'

// what the model may do is decided here, not by the model
export function allowed(tool: string, text: string): boolean {
  // only a plain yes places an order, and code does that itself
  if (tool === 'place_order') return false
  // cancelling cannot be undone, so the person has to have said it
  return tool !== 'cancel_order' || mayCancel(text)
}

const KNOWN: readonly string[] = [...LABELS, 'fish', 'sesame', 'mustard']

// rules said in chat only get stricter. "no thanks" must not become an allergy
export function remember(had: Rules, said: Read, text: string): Rules {
  const avoid = said.avoid.filter((a) => KNOWN.includes(a) || /allerg/i.test(text))
  return tighten(had, { diet: said.diet, avoid })
}

// adds those rules to every search and cart call, even if the model forgot them
export function withRules(tool: string, args: Record<string, unknown>, chat: Rules): Record<string, unknown> {
  if (tool !== 'search_restaurants' && tool !== 'add_to_cart') return args
  const theirs = { diet: (args.diet as Diet | undefined) ?? 'nonveg', avoid: (args.avoid_allergens as string[]) ?? [] }
  const r = tighten(theirs, chat)
  return {
    ...args,
    ...(r.diet === 'nonveg' ? {} : { diet: r.diet }),
    ...(r.avoid.length ? { avoid_allergens: r.avoid } : {}),
  }
}
