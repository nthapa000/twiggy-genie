'use client'
import { useEffect, useState } from 'react'

// food only. Nothing about allergies or how anyone eats, those are serious here
const JOKES = [
  'I told my dosa a secret. It folded.',
  'Biryani is never late. The hungry are just early.',
  'The samosa has three corners and no plans to leave any of them.',
  'I ordered one plate of momos to share. I am still looking for someone.',
  'Paneer walked into the menu and took over half of it.',
  'My idli is very calm. It has been through a lot of steam.',
  'The naan and the roti stopped talking. There was too much tension in the dough.',
  'Chai is not a drink. It is a meeting that nobody wants to end.',
]

export function Joke() {
  // picked after loading, so the server and the screen never disagree
  const [n, setN] = useState<number>()
  useEffect(() => {
    const t = setTimeout(() => setN(Math.floor(Math.random() * JOKES.length)))
    return () => clearTimeout(t)
  }, [])
  if (n === undefined) return null
  return (
    <p className="mt-4 border-l-4 border-mango pl-3">
      {JOKES[n]}{' '}
      <button type="button" className="underline" onClick={() => setN((n + 1) % JOKES.length)}>
        Another
      </button>
    </p>
  )
}
