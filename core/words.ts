// one allergen has many names. This file turns them all into one word

// the only allergens the restaurants label in our data
export const LABELS = ['dairy', 'gluten', 'soy', 'peanut', 'tree_nut', 'egg', 'shellfish'] as const

const NAMES: Record<string, string> = {
  peanut: 'peanut groundnut moongphali mungfali shengdana',
  tree_nut: 'cashew kaju almond badam walnut akhrot pistachio pista hazelnut pecan',
  dairy: 'dairy milk lactose doodh paneer curd dahi yogurt yoghurt ghee butter makhan makhani cheese cream malai khoya',
  gluten: 'gluten wheat maida atta gehu semolina rava sooji barley',
  soy: 'soy soya soybean tofu',
  egg: 'egg anda omelette',
  shellfish: 'shellfish prawn shrimp crab lobster jhinga',
  fish: 'fish machli machhi tuna salmon',
  sesame: 'sesame til tahini',
  mustard: 'mustard sarson',
}
// a word that stands for several allergens
const GROUPS: Record<string, string[]> = {
  nut: ['peanut', 'tree_nut'],
  seafood: ['fish', 'shellfish'],
}
// names that sound like an allergen but are not
const FALSE_ALARM = /\b(peanut|cocoa|shea) butter\b|\b(coconut|almond|soy|oat|rice) (milk|cream|curd)\b/g

const ONE = new Map(Object.entries(NAMES).flatMap(([key, w]) => w.split(' ').map((x) => [x, key] as const)))

// "Peanuts " -> "peanut"
export const base = (w: string) => {
  const s = w.toLowerCase().trim()
  return s.length > 3 && s.endsWith('s') && !s.endsWith('ss') ? s.slice(0, -1) : s
}
export const split = (s: string) =>
  s
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map(base)

// what a person typed -> our words. A word we do not know is kept, never dropped
export function norm(list: string[]): string[] {
  const out = new Set<string>()
  for (const raw of list) {
    const w = base(raw.replace(/[\s_-]+/g, ' '))
    if (!w) continue
    if (w === 'tree nut') out.add('tree_nut')
    else if (GROUPS[w]) GROUPS[w].forEach((x) => out.add(x))
    else out.add(ONE.get(w) ?? ONE.get(split(w).at(-1) ?? '') ?? w)
  }
  return [...out].sort()
}

// allergens a dish name gives away, plus its plain words
export function hints(name: string): Set<string> {
  // the first word of a false alarm still counts: peanut butter is peanut
  const s = name.toLowerCase().replace(FALSE_ALARM, (m) => m.split(' ')[0] ?? '')
  const w = split(s)
  return new Set([...w, ...w.map((x) => ONE.get(x) ?? x)])
}
