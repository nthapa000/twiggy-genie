// is this message a plain yes, and nothing else? English, Hinglish and Hindi

// "do" means two in Hindi, so it counts only right after "kar". "place" counts only with "it" or "the order"
const YES = [
  'yes|yeah|yep|yup|y|perfect|chalega|chalo|(looks|sounds) good|ok|okay|sure|confirm|confirmed|done|proceed|haan|han|haa|ha|theek|thik|bilkul|हाँ|हां|ठीक',
  '(place|confirm|order) (it|this|order|(the|my|this) order)',
  'go ahead',
  'do it',
  '((place|order|confirm) )?(kar (do|de|dijiye)|kardo|karo)|कर दो|करो|कर दीजिए',
].join('|')
// words that may stand beside a yes without changing it
const FILL = 'please|and|now|i|great|cool|thing|ji|hai|bhai|yaar|order|thanks|thank you|जी|है|ऑर्डर'
const WHOLE = new RegExp(`^(?:(?:${YES}|${FILL})(?:\\s+|$))+$`)
const SOME = new RegExp(`(?:^|\\s)(?:${YES})(?:\\s|$)`)

export function isYes(msg: string): boolean {
  const s = msg
    .toLowerCase()
    .replace(/[!.,।]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  // laughing is not agreeing
  if (/^ha( ha)+$/.test(s)) return false
  // one other word, such as "but", "two" or "no", makes it something else
  return WHOLE.test(s) && SOME.test(s)
}

// cancelling cannot be undone. Without a model, only a whole message that says so counts
const CANCEL =
  /^(?:please )?(?:(?:cancel|radd)(?: (?:it|this|that|(?:my |the )?(?:last )?order))?(?: (?:kar do|kardo|karo))?|(?:mera )?order (?:cancel|radd)(?: (?:kar do|kardo|karo))?|ऑर्डर रद्द कर दो)(?: please)?$/
export const isCancel = (msg: string) =>
  CANCEL.test(
    msg
      .toLowerCase()
      .replace(/[!.,।]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
  )

// for the model's tool: the person spoke of cancelling, and neither refused it nor only asked
export const mayCancel = (msg: string) =>
  /cancel|radd|रद्द/i.test(msg) &&
  !/\b(don'?t|do not|never|not|mat|nahi|nahin|can i|could i|if i|later)\b|मत|नहीं/i.test(msg)
