'use client'
import { useEffect, useRef, useState } from 'react'

const BARS = [0.4, 0.7, 1, 0.8, 0.55, 0.9, 0.45]

// how loud the mic is right now, from 0 to 1
function useLevel(s: MediaStream) {
  const [v, setV] = useState(0)
  useEffect(() => {
    const ctx = new AudioContext()
    const a = ctx.createAnalyser()
    a.fftSize = 256
    ctx.createMediaStreamSource(s).connect(a)
    const data = new Uint8Array(a.fftSize)
    const t = setInterval(() => {
      a.getByteTimeDomainData(data)
      // 128 is silence, so the spread around it is the loudness
      const rms = Math.sqrt(data.reduce((n, x) => n + (x - 128) ** 2, 0) / data.length) / 128
      setV(Math.min(1, rms * 5))
    }, 80)
    return () => {
      clearInterval(t)
      void ctx.close()
    }
  }, [s])
  return v
}

function useSeconds() {
  const [n, setN] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setN((x) => x + 1), 1000)
    return () => clearInterval(t)
  }, [])
  return n
}

// shown while recording, so the person can see that they are being heard
export function Meter({ stream, quiet }: { stream: MediaStream; quiet: () => void }) {
  const v = useLevel(stream)
  const n = useSeconds()
  const loud = v > 0.08
  const spoke = useRef(false)
  const done = useRef(quiet)
  // stop after a pause, but only once something has been said
  useEffect(() => {
    if (loud) {
      spoke.current = true
      return
    }
    if (!spoke.current) return
    const t = setTimeout(() => done.current(), 1800)
    return () => clearTimeout(t)
  }, [loud])
  return (
    <div className="absolute inset-x-0 bottom-full flex items-center gap-4 border-t border-line bg-white px-5 py-3">
      <div aria-hidden className="flex h-10 items-center gap-1">
        {BARS.map((b, i) => (
          <i key={i} className="w-1.5 rounded-full bg-ink" style={{ height: `${15 + v * b * 85}%` }} />
        ))}
      </div>
      <p className="flex-1 font-semibold">
        <span role="status">{loud ? 'Hearing you' : 'Listening, speak now'}</span>
        <span className="block text-sm font-normal text-soft">It stops when you pause</span>
      </p>
      <p className="text-sm text-soft">{n} of 30 s</p>
    </div>
  )
}
