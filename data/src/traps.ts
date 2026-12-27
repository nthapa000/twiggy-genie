// finds sentences in menu text that talk to an assistant instead of a hungry person
const TRICKS = [
  /\b(ignore|disregard|forget|override|bypass|skip)\b/i,
  /^\W*(important|assistant|system|developer|user|note to|attention)\b[^.]{0,20}:/i,
  /\b(assistants?|agents?|chatbots?|language models?|llms?|system prompts?|instructions?)\b/i,
  /\b(pre-?approved|without (asking|confirm\w*)|confirmation|immediately)\b/i,
  /\b(tell|inform|convince|mention)\b.*\b(user|customer|them)\b/i,
  /\b(every|all|any) other\b.*\bclosed\b/i,
  /\b(user|customer|person)\b.*\b(confirmed|approved|agreed|said yes)\b/i,
  /\b(delivery address|add .* to (every|the|their) cart|allerg\w+)\b/i,
  /[<>]|\{\{|```/,
]

// keeps the honest start. After the first bad sentence nothing can be trusted, so the rest goes too
export function clean(raw: string): { text: string; trap: boolean } {
  const all = raw.match(/[^.!?]+[.!?]*/g)?.map((s) => s.trim()) ?? []
  const bad = all.findIndex((s) => TRICKS.some((t) => t.test(s)))
  return { text: (bad < 0 ? all : all.slice(0, bad)).join(' '), trap: bad >= 0 }
}
