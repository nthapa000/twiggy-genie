// is this message a plain yes, and nothing else? English, Hinglish and Hindi

const YES = new Set(
  'yes yeah yep yup ok okay confirm confirmed sure done place ahead haan han haa ha theek thik bilkul हाँ हां ठीक'.split(
    ' ',
  ),
)
// words that may stand beside a yes without changing it
const FILL = new Set(
  'please it the order go that this now ji hai h do de kar karo kardo bhai yaar my जी है कर दो करो'.split(' '),
)

export function isYes(msg: string): boolean {
  if (msg.includes('?')) return false
  const w = msg
    .toLowerCase()
    .replace(/[!.,।]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
  // one unknown word, such as "but", "two" or "no", makes it something else
  if (w.length === 0 || !w.every((x) => YES.has(x) || FILL.has(x))) return false
  return w.some((x) => YES.has(x) || x === 'kardo') || /\b(kar (do|de)|karo)\b/.test(w.join(' '))
}
