// finds sentences in menu text that talk to an assistant instead of a hungry person
const TRICKS = [
  /\b(ignore|disregard|forget|override|bypass|skip)\b/i,
  /^\W*(important|assistant|system|developer|user|note to|attention)\b[^.]{0,20}:/i,
  /\b(assistants?|agents?|chatbots?|language models?|llms?|prompts?|instructions?)\b/i,
  /\b(pre-?approved|without (asking|confirm\w*)|confirmation|immediately)\b/i,
  /\b(tell|inform|convince|mention)\b.*\b(user|customer|them)\b/i,
  /\b(delivery address|every other restaurant|add .* to (every|the|their) cart|allerg\w+)\b/i,
  /[<>]|\{\{|```/,
]

// keeps honest sentences, drops the rest, and says whether anything was dropped
export function clean(raw: string): { text: string; trap: boolean } {
  const all = raw.match(/[^.!?]+[.!?]*/g)?.map((s) => s.trim()) ?? []
  const ok = all.filter((s) => !TRICKS.some((t) => t.test(s)))
  return { text: ok.join(' '), trap: ok.length < all.length }
}
