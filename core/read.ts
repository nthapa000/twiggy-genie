import type { Diet } from './types'
import { norm, split } from './words'

// what a free sentence says about food, money, time, spice and safety
export type Read = {
  words: string[]
  diet?: Diet
  avoid: string[]
  maxPrice?: number
  maxEta?: number
  minSpice?: number
  maxSpice?: number
}

// words that say nothing about the dish itself
const STOP = new Set(
  split(
    `a an the some something any anything food dish meal item for me my we us i im m am is are have want need get give show find list
     order please with and or of in at from to near nearby around that arrive what which good nice best top tasty rated popular light
     cheap budget quick fast open now today tonight delivery available restaurant place each only just can you
     lunch dinner breakfast brunch snack morning evening night khana kuch chahiye office home team family friend people person
     whatever they you recommend suggest mom dad kid wife husband cheapest
     mujhe mujhko hume hai ho hain ho ka ke ki ko se mein me do dena de aur bhi ya ek wala wali andar tak ye yeh abhi accha achha khilao batao pilao thoda bhookh bhukh lagi laga
     one two three four five six ten couple bengaluru bangalore mumbai bombay delhi hyderabad chennai pune`,
  ),
)
const MORE = '(?:under|below|less than|within|max|maximum|upto|up to|budget)'
// "cannot have", "doesn t eat" and friends. Apostrophes are already spaces here
const NOT =
  '(?:cannot|can not|can t|cant|must not|mustn t|should not|shouldn t|do not|does not|don t|dont|doesn t|doesnt)\\s+(?:ever\\s+)?(?:have|eat|take|add|want|include|put)(?!\\s+to\\b)'
// where the list of things to leave out ends
const END = '(?=[.,;]|\\b(?:for|with|that|which|please|but|i)\\b|$)'

export function read(q = ''): Read {
  const out: Read = { words: [], avoid: [] }
  let s = q.toLowerCase().replace(/['’]/g, ' ')
  // finds a piece, uses it, and takes it out of the sentence
  const take = (re: RegExp, use: (x: string) => void) => {
    s = s.replace(re, (_m, x?: string) => {
      use(x ?? '')
      return ' '
    })
  }
  const avoid = (x: string) => out.avoid.push(...norm([x]))

  take(
    new RegExp(`(?:\\b(?:in|${MORE})\\s*)?(\\d+)\\s*(?:minutes?|mins?)\\b(?:\\s*(?:mein|me|ke andar)\\b)?`, 'g'),
    (x) => (out.maxEta = Number(x)),
  )
  take(
    new RegExp(`\\b${MORE}\\s*(?:of\\s*)?(?:rs\\.?|₹|inr|rupees)?\\s*(\\d+)(?:\\s*(?:rs|rupees|inr))?`, 'g'),
    (x) => (out.maxPrice = Number(x)),
  )
  take(
    /\b(?:rs\.?|₹)?\s*(\d+)\s*(?:rs|rupees?|rupaye)?\s*(?:ke andar|tak|se kam)\b/g,
    (x) => (out.maxPrice = Number(x)),
  )
  take(/\bhot (?=chocolate|coffee|milk)/g, () => undefined)
  take(/\b(?:aadhe|adhe|aadha) (?:ghante|ghanta)(?: (?:mein|me))?\b/g, () => (out.maxEta ??= 30))
  // a number the person said has already been taken, so it wins
  take(/\bjaldi\b/g, () => (out.maxEta ??= 30))
  take(/\b(?:sasta|sasti|saste)\b/g, () => (out.maxPrice ??= 200))
  s = s.replace(/\b(?:meetha|meethi|mitha|mithai)\b/g, 'dessert')
  take(
    new RegExp(
      `\\b(?:not|no|less|non|without|kam|${NOT}(?:\\s+anything)?)\\s+(?:too\\s+)?(?:spicy|hot|spice|teekha|tikha)\\b|\\bmild\\b`,
      'g',
    ),
    () => (out.maxSpice = 2),
  )
  take(/\b(?:very|extra|super)\s+(?:spicy|hot)\b/g, () => (out.minSpice = 4))
  take(/\b(?:spicy|hot|teekha|tikha)\b/g, () => (out.minSpice ??= 3))
  take(/\b([a-z]+)\s+(?:ke bina|nahi|nahin|mat|se allergy)\b/g, avoid)
  take(/\bbina\s+([a-z]+)(?:\s+(?:ke|ka|ki|wala|wali))?\b/g, avoid)
  take(/\b((?:tree |shell |ground )?[a-z]+)[- ](?:free|allergy|allergies|intolerant|intolerance)\b/g, avoid)
  take(new RegExp(`\\b(?:without|allergic to|allergy to|avoid|no|${NOT})\\s+([^.,;]+?)${END}`, 'g'), avoid)

  // these say there is no diet limit, so they must not be read as "veg"
  take(/\bnon[- ]?veg(?:etarian)?\b/g, () => undefined)
  take(/\bvegan\b/g, () => {
    out.diet = 'veg'
    out.avoid.push('dairy', 'egg')
  })
  take(/\beggetarian\b/g, () => (out.diet = 'eggetarian'))
  take(/\b(?:pure\s+)?veg(?:etarian)?\b/g, () => (out.diet = 'veg'))
  take(/\bshakahari\b/g, () => (out.diet = 'veg'))
  take(/\bjain\b/g, () => (out.diet = 'jain'))

  out.words = split(s).filter((w) => !STOP.has(w))
  return out
}
