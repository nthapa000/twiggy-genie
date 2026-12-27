import { read } from './read'

// code decides whether to ask. The model only words the question
export type Know = { cart: number; offered: number; usuals: number; asked: boolean }
export type Move = 'ask' | 'act' | 'talk'

const TALK =
  /^(?:(?:hi+|hey|hello|yo|namaste|thanks?|thank you|thx|bye|good (?:morning|evening|night)|नमस्ते|धन्यवाद)[\s!.,]*)+$/i
// points at something said before
const BACK =
  /\b(make it|swap|replace|change (?:it|that)|(?:first|second|third|last) one|that one|this one|another one|same again|double it|one more)\b/i
const USUAL = /\b(usual|same as (?:last time|before)|hamesha wala)\b/i
// asks about an order or the cart, so there is nothing to choose
const ORDER = /\b(where|track|status|cancel|cart|kahan)\b/i
// words that show hunger but name no food
const VAGUE = new Set(
  'surprise hungry starving bhook bhookh bhukh lagi something anything hmm whatever feed eat want decide choose lets let'.split(
    ' ',
  ),
)

export function decide(text: string, k: Know): Move {
  const t = text.trim()
  if (TALK.test(t)) return 'talk'
  // never two questions in a row
  if (k.asked) return 'act'
  if (USUAL.test(t)) return k.usuals === 1 ? 'act' : 'ask'
  if (BACK.test(t)) return k.cart + k.offered > 0 ? 'act' : 'ask'
  if (ORDER.test(t)) return 'act'
  const r = read(t)
  const limits = [r.diet, r.maxPrice, r.maxEta, r.minSpice, r.maxSpice].some((x) => x !== undefined)
  return limits || r.avoid.length > 0 || r.words.some((w) => !VAGUE.has(w)) ? 'act' : 'ask'
}
