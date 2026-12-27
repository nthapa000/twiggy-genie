// one pill holds the label, the city and the arrow, with one focus line round all of it
export function City({ list, value, pick }: { list: string[]; value: string; pick: (c: string) => void }) {
  return (
    <label className="mt-6 inline-flex items-center gap-2 rounded-full border border-line bg-white pl-4 focus-within:border-ink focus-within:ring-1 focus-within:ring-ink">
      <span className="text-soft">Deliver in</span>
      <span className="relative">
        <select
          value={value}
          onChange={(e) => pick(e.target.value)}
          className="quiet cursor-pointer appearance-none bg-transparent py-2 pr-9 font-semibold"
        >
          {list.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <svg
          aria-hidden="true"
          viewBox="0 0 12 8"
          className="pointer-events-none absolute top-1/2 right-4 w-3 -translate-y-1/2"
        >
          <path d="M1 1.5 6 6.5 11 1.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      </span>
    </label>
  )
}
