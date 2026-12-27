import type { NextConfig } from 'next'

// sent with every page and reply
const safe = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), geolocation=(), microphone=(self)' },
]

const conf: NextConfig = {
  serverExternalPackages: ['@node-rs/argon2'],
  headers: async () => [{ source: '/:path*', headers: safe }],
}
export default conf
