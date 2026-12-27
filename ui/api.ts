// one way to call our API from the screen. A refusal comes back with its own words
export async function call<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const r = await fetch(path, {
    method,
    headers: body ? { 'content-type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  })
  const j = (await r.json().catch(() => ({}))) as T & { message?: string }
  if (!r.ok) throw new Error(j.message ?? 'Something went wrong. Try again.')
  return j
}

export const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`
export const words = (s: string) => s.replaceAll('_', ' ').toLowerCase()
