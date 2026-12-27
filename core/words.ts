// one allergen has many names. This file turns them all into one word

// the only allergens the restaurants label in our data
export const LABELS = ['dairy', 'gluten', 'soy', 'peanut', 'tree_nut', 'egg', 'shellfish'] as const

const NAMES: Record<string, string> = {
  peanut: 'peanut groundnut moongphali mungfali shengdana',
  tree_nut: 'treenut cashew cashewnut kaju almond badam walnut akhrot pistachio pista hazelnut pecan',
  dairy:
    'dairy milk lactose doodh paneer curd dahi yogurt yoghurt ghee butter makhan makhani cheese cream malai khoya casein whey',
  gluten: 'gluten wheat maida atta gehu semolina rava sooji barley celiac coeliac',
  soy: 'soy soya soybean soyabean tofu',
  egg: 'egg anda omelette',
  shellfish: 'shellfish prawn shrimp crab lobster jhinga crustacean',
  fish: 'fish machli machhi tuna salmon',
  sesame: 'sesame til tahini',
  mustard: 'mustard sarson',
  onion: 'onion pyaaz pyaz pyaj kanda',
  // one word that stands for two allergens
  'peanut tree_nut': 'nut',
  'fish shellfish': 'seafood',
}
const ONE = new Map(Object.entries(NAMES).flatMap(([key, w]) => w.split(' ').map((x) => [x, key.split(' ')] as const)))

// names that sound like an allergen but are not. The first word still counts
const FALSE_ALARM = /\b(peanut|cocoa|shea) butter\b|\b(coconut|almond|soy|oat|rice) (milk|cream|curd)\b/g
const calm = (s: string) => s.toLowerCase().replace(FALSE_ALARM, (m) => m.split(' ')[0] ?? '')

// words around an allergy that are not the allergy itself
const NOISE = new Set(
  'allergy allergie allergic allergen intolerant intolerance free product to no any all of the a an i am im m have has severe mild my is not none nothing nil na with without oil sauce or and avoid please food item bean contain containing n null hai se ko ka ke ki mujhe nahi bina'.split(
    ' ',
  ),
)

// "Peanuts " -> "peanut"
export const base = (w: string) => {
  const s = w.toLowerCase().trim()
  return s.length > 3 && s.endsWith('s') && !s.endsWith('ss') ? s.slice(0, -1) : s
}
// any script, so that Hindi words are not lost
export const split = (s: string) =>
  s
    .toLowerCase()
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(Boolean)
    .map(base)

// what a person typed -> our words. "peanuts, shell fish" gives both. An unknown word is kept, never dropped
export function norm(list: string[]): string[] {
  const out = new Set<string>()
  for (const part of list.flatMap((t) => calm(t).split(/[,;/&+]|\band\b|\bor\b/))) {
    const w = split(part)
    for (let i = 0; i < w.length; i++) {
      const word = w[i] ?? ''
      const pair = ONE.get(word + (w[i + 1] ?? ' '))
      if (pair) i++
      for (const x of pair ?? ONE.get(word) ?? (NOISE.has(word) ? [] : [word])) out.add(x)
    }
  }
  return [...out].sort()
}

// allergens a dish name gives away, plus its plain words
export function hints(name: string): Set<string> {
  const w = split(calm(name))
  return new Set([...w, ...w.flatMap((x) => ONE.get(x) ?? [])])
}
