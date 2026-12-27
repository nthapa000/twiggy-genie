import { Mark } from '@/ui/mark'

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-24">
      <p className="flex items-center gap-2 font-head text-2xl font-extrabold">
        <Mark /> twiggy genie
      </p>
      <h1 className="mt-10 font-head text-5xl leading-none font-bold text-balance">
        Order food by saying it. See proof that it is safe.
      </h1>
      <p className="mt-6 text-lg text-soft">The kitchen opens soon.</p>
    </main>
  )
}
