// says which version is live
export const dynamic = 'force-dynamic'
export const GET = () => Response.json({ ok: true, commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? 'local' })
