// the order simulator. No worker: the stage is worked out from the time

// seconds after placing. The first two last 90 s so that a person can still cancel
const STEPS = [
  { stage: 'PLACED', from: 0 },
  { stage: 'ACCEPTED', from: 60 },
  { stage: 'PREPARING', from: 90 },
  { stage: 'OUT_FOR_DELIVERY', from: 150 },
  { stage: 'DELIVERED', from: 210 },
] as const
export type Stage = (typeof STEPS)[number]['stage'] | 'CANCELLED'

export function stageAt(placed: Date, now: Date, cancelled: Date | null = null): Stage {
  if (cancelled) return 'CANCELLED'
  const s = (now.getTime() - placed.getTime()) / 1000
  return STEPS.findLast((x) => s >= x.from)?.stage ?? 'PLACED'
}

// seconds until delivered on the demo clock
const DONE = STEPS[4].from

// the estimate, counted down at the demo clock's speed
export function minutesLeft(placed: Date, now: Date, eta: number): number {
  const gone = (now.getTime() - placed.getTime()) / 1000 / DONE
  return Math.ceil(eta * Math.min(1, Math.max(0, 1 - gone)))
}

export const canCancel = (s: Stage) => s === 'PLACED' || s === 'ACCEPTED'

export const timeline = (placed: Date) =>
  STEPS.map((x) => ({ stage: x.stage, at: new Date(placed.getTime() + x.from * 1000) }))
