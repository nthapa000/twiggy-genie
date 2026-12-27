// whole rupees only

// above this, every order needs a second yes
export const ASK_ABOVE = 2000
export type Ask = 'above_2000' | 'over_budget' | 'unchecked_allergen'

export const total = (lines: { price: number; qty: number }[]) => lines.reduce((s, l) => s + l.price * l.qty, 0)

// why this order must be asked about again. Empty means one yes is enough
export function askAgain(sum: number, budget: number | null, unchecked: string[]): Ask[] {
  const out: Ask[] = []
  if (sum > ASK_ABOVE) out.push('above_2000')
  if (budget !== null && sum > budget) out.push('over_budget')
  if (unchecked.length > 0) out.push('unchecked_allergen')
  return out
}
