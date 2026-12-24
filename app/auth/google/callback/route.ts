import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import type { NextRequest } from 'next/server'
import { backTo } from '@/domain/access'
import { ATTEMPT } from '@/server/auth'
import { googleReady, whoIs, type Attempt } from '@/server/google'
import { finishGoogle } from '@/server/google-login'

export async function GET(r: NextRequest) {
  const jar = await cookies(), kept = jar.get(ATTEMPT)?.value, p = r.nextUrl.searchParams, code = p.get('code')
  jar.delete(ATTEMPT)
  let attempt: Attempt | null = null
  try { attempt = kept ? JSON.parse(kept) as Attempt : null } catch { /* a broken cookie is no cookie */ }
  const back = attempt?.link ? '/settings' : '/login'
  if (p.get('error') === 'access_denied') redirect(back)
  // The state proves that this browser started this login.
  if (!googleReady || !code || !attempt?.state || p.get('state') !== attempt.state) redirect(back + '?google=failed')
  const who = await whoIs(code, attempt).catch(e => { console.error(e); return null })
  const to = who && await finishGoogle(who, attempt.link, backTo(attempt.next))
  redirect(to ? to === '/' ? backTo(attempt.next) : to : back + '?google=failed')
}
