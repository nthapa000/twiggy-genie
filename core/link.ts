// the link holds dish ids and quantities, and nothing about the person
export const cartLink = (lines: { dish_id: string; quantity: number }[]) =>
  `/cart?d=${lines.map((l) => `${l.dish_id}.${l.quantity}`).join(',')}`
