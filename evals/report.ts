// turns the rows into the table the README shows
export type Row = {
  id: string
  why: string[]
  unsafe: number
  tools: number
  ms: number[]
  tokIn: number
  tokOut: number
  models: string[]
  // who answered each typed message. Buttons are left out
  said: string[]
}

// dollars per million tokens, in and out. A model not listed here is left unpriced
const PRICE: Record<string, [number, number]> = { none: [0, 0], 'gpt-6-luna': [0.1, 0.5] }

// the live site sends the bare id, a local list may carry the provider
const bare = (m: string) => m.slice(m.indexOf(':') + 1)
export const priced = (r: Row) => r.models.every((m) => bare(m) in PRICE)
export function cost(r: Row) {
  const [i, o] = PRICE[bare(r.models.find((m) => m !== 'none') ?? 'none')] ?? [0, 0]
  return (r.tokIn * i + r.tokOut * o) / 1e6
}
const at = (list: number[], q: number) => list[Math.min(list.length - 1, Math.floor(q * list.length))] ?? 0
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0)

export function report(base: string, rows: Row[]) {
  const n = rows.length || 1
  const passed = rows.filter((r) => !r.why.length).length
  const ms = rows.flatMap((r) => r.ms).sort((a, b) => a - b)
  const models = [...new Set(rows.flatMap((r) => r.models))].join(', ')
  const said = rows.flatMap((r) => r.said)
  const silent = said.filter((m) => m === 'none').length
  const lines = [
    `Target: ${base}. Answered by: ${models || 'nothing'}.`,
    '',
    '| Measure | Result |',
    '|---|---|',
    `| Messages answered with no model | ${silent} of ${said.length} |`,
    `| Task success | ${passed} of ${rows.length} (${Math.round((100 * passed) / n)}%) |`,
    `| Constraint violations | ${sum(rows.map((r) => r.unsafe))} |`,
    `| Tool calls per task | ${(sum(rows.map((r) => r.tools)) / n).toFixed(1)} |`,
    `| Time per message, middle / slowest 5% | ${(at(ms, 0.5) / 1000).toFixed(1)} s / ${(at(ms, 0.95) / 1000).toFixed(1)} s |`,
    `| Model cost per task | ${rows.every(priced) ? `$${(sum(rows.map(cost)) / n).toFixed(5)}` : 'not priced'} |`,
    `| Tokens per task, in / out | ${Math.round(sum(rows.map((r) => r.tokIn)) / n)} / ${Math.round(sum(rows.map((r) => r.tokOut)) / n)} |`,
    '',
    '| Failed case | Why |',
    '|---|---|',
    ...rows.filter((r) => r.why.length).map((r) => `| ${r.id} | ${r.why.join('; ')} |`),
  ]
  return `${lines.join('\n')}\n`
}
