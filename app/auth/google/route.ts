import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { ATTEMPT, getMe, shortCookie } from '@/server/auth'
import { googleReady, googleUrl, newAttempt } from '@/server/google'

/** Sends the visitor to Google. Somebody who is logged in connects Google to that account instead. */
export async function GET() {
  if (!googleReady) redirect('/login')
  const attempt = newAttempt(!!await getMe())
  ;(await cookies()).set(ATTEMPT, JSON.stringify(attempt), shortCookie)
  redirect(googleUrl(attempt))
}
