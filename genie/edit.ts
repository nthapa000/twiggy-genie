import { say, use } from './session'
import type { Session } from './session'

// changes to what is already in the cart, understood with no model
const NUM = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
const HINDI: Record<string, number> = { ek: 1, do: 2, teen: 3, char: 4, paanch: 5 }

// 1 when the word is not a number
export function count(w = ''): number {
  const x = w.toLowerCase()
  return Number(x) || HINDI[x] || NUM.indexOf(x) + 1 || 1
}

const HOW_MANY =
  /\bmake (?:it|that|them|this|the [a-z ]+?) (\d+|one|two|three|four|five|six|seven|eight|nine|ten|ek|do|teen|char|paanch)\b/i
const DOUBLE = /\bdouble (?:it|that|this|the)\b/i
const MORE = /\b(?:one more|another one|ek aur)\b/i
const DROP = /\b(remove|delete|take out|drop|hata do|nikal do|hatao)\b/i
const SWAP = /\b(swap|replace|change)\b/i

type Line = { dish_id: string; name: string; quantity: number }

// the line the sentence names, or the only line there is
function meant(text: string, lines: Line[]): Line | undefined {
  const said = new Set(text.toLowerCase().match(/[a-z]+/g))
  const hits = lines.filter((l) =>
    l.name
      .toLowerCase()
      .replace(/\(.*\)/, '')
      .split(/\s+/)
      .some((w) => said.has(w)),
  )
  if (hits.length === 1) return hits[0]
  return lines.length === 1 ? lines[0] : undefined
}

async function swap(s: Session, line: Line) {
  // what they want instead, or the same kind of dish
  const wish = s.text.match(/\b(?:for|with)\b(.+)$/i)?.[1] ?? ''
  const kind =
    line.name
      .replace(/\(.*\)/, '')
      .trim()
      .split(/\s+/)
      .at(-1) ?? ''
  const query =
    /\b(something|anything)\b/i.test(wish) || !wish ? `${kind} ${wish.replace(/\b(something|anything)\b/i, '')}` : wish
  await use(s, 'search_restaurants', { query: query.trim() })
  say(s, `Pick one to add, then say "remove the ${kind.toLowerCase()}" to take out ${line.name}.`)
}

// true when the sentence was about the cart and has been answered
export async function edit(s: Session, set: (dish: string, qty: number) => Promise<void>): Promise<boolean> {
  const t = s.text
  const n = t.match(HOW_MANY)?.[1]
  const kind = n
    ? 'many'
    : DOUBLE.test(t)
      ? 'double'
      : MORE.test(t)
        ? 'more'
        : DROP.test(t)
          ? 'drop'
          : SWAP.test(t)
            ? 'swap'
            : ''
  if (!kind) return false
  const cart = await s.shop.run('view_cart')
  const lines = (cart.lines ?? []) as unknown as Line[]
  if (!lines.length) return false
  const line = meant(t, lines)
  if (!line) {
    s.emit({
      type: 'ask',
      question: 'Which dish do you mean?',
      options: lines.map((l) => `remove ${l.name}`).slice(0, 4),
    })
  } else if (kind === 'swap') await swap(s, line)
  else if (kind === 'drop') {
    const r = await use(s, 'add_to_cart', { dish_id: line.dish_id, quantity: 0, mode: 'set' })
    say(s, r.ok ? `Took out ${line.name}.` : (r.message ?? 'I could not remove that.'))
  } else {
    const qty = kind === 'many' ? count(n) : kind === 'double' ? line.quantity * 2 : line.quantity + 1
    await set(line.dish_id, qty)
  }
  return true
}
