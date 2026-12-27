// the square mark: a dot means checked and safe, a bar means blocked, empty means waiting
export type State = 'ok' | 'no' | 'wait'
const word: Record<State, string> = { ok: 'Safe', no: 'Blocked', wait: 'Waiting' }
const tone: Record<State, string> = { ok: 'border-leaf', no: 'border-chilli', wait: 'border-mute' }

export function Mark({ s = 'ok', big = false }: { s?: State; big?: boolean }) {
  return (
    <span
      role="img"
      aria-label={word[s]}
      className={`inline-grid shrink-0 place-items-center rounded-[3px] border-2 ${tone[s]} ${s === 'wait' ? '' : 'bg-white'} ${big ? 'size-6' : 'size-[18px]'}`}
    >
      {s === 'ok' && <i className="size-1/2 rounded-full bg-leaf" />}
      {s === 'no' && <i className="h-1/4 w-2/3 bg-chilli" />}
    </span>
  )
}

const FOOD = {
  veg: { word: 'Vegetarian', ring: 'border-leaf', dot: 'rounded-full bg-leaf' },
  egg: { word: 'Contains egg', ring: 'border-yolk', dot: 'rounded-full bg-yolk' },
  nonveg: {
    word: 'Non-vegetarian',
    ring: 'border-chilli',
    dot: 'bg-chilli [clip-path:polygon(50%_0,100%_100%,0_100%)]',
  },
}

// what a dish is made of. Meat is a triangle too, so colour is not the only sign
export function Food({ type }: { type: keyof typeof FOOD }) {
  const f = FOOD[type]
  return (
    <span
      role="img"
      aria-label={f.word}
      title={f.word}
      className={`inline-grid size-[18px] shrink-0 place-items-center rounded-[3px] border-2 bg-white ${f.ring}`}
    >
      <i className={`size-1/2 ${f.dot}`} />
    </span>
  )
}
