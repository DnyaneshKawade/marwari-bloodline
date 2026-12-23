import 'server-only'
import { createHash, randomBytes } from 'node:crypto'
import { cleanEmail } from './password'
import { googleProblem } from './setup'
import { siteUrl } from './site'

/** Sign in with Google: the OpenID Connect code flow, with state, nonce and PKCE. */
const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_TEST_URL } = process.env
const AUTH_URL = GOOGLE_TEST_URL ? GOOGLE_TEST_URL + '/auth' : 'https://accounts.google.com/o/oauth2/v2/auth'
const TOKEN_URL = GOOGLE_TEST_URL ? GOOGLE_TEST_URL + '/token' : 'https://oauth2.googleapis.com/token'
const redirect_uri = siteUrl + '/auth/google/callback'

/** Why the buttons are not shown; null when they are. Only admin is told. */
export const googleOff = googleProblem(process.env)
export const googleReady = !googleOff

export type Attempt = { state: string; nonce: string; verifier: string; link: boolean; /** The page to open after the login. */ next: string }
export type GooglePerson = { sub: string; email: string; name: string }

const secret = () => randomBytes(32).toString('base64url')
export const newAttempt = (link: boolean, next = '/'): Attempt => ({ state: secret(), nonce: secret(), verifier: secret(), link, next })

export const googleUrl = (a: Attempt) => AUTH_URL + '?' + new URLSearchParams({
  client_id: GOOGLE_CLIENT_ID!, redirect_uri, response_type: 'code', scope: 'openid email profile', state: a.state, nonce: a.nonce,
  code_challenge: createHash('sha256').update(a.verifier).digest('base64url'), code_challenge_method: 'S256', prompt: 'select_account',
})

/** Swaps the code for the person. The token comes straight from Google over HTTPS, so its signature needs no check, but its contents do. */
export async function whoIs(code: string, a: Attempt): Promise<GooglePerson | null> {
  const r = await fetch(TOKEN_URL, { method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(10_000), body: new URLSearchParams({ code, client_id: GOOGLE_CLIENT_ID!, client_secret: GOOGLE_CLIENT_SECRET!, redirect_uri, grant_type: 'authorization_code', code_verifier: a.verifier }) })
  if (!r.ok) { console.error('Google refused the code:', r.status, (await r.text()).slice(0, 300)); return null }
  const { id_token } = await r.json() as { id_token?: string }
  const c = JSON.parse(Buffer.from(id_token?.split('.')[1] ?? '', 'base64url').toString() || '{}') as Record<string, unknown>
  const right = ['https://accounts.google.com', 'accounts.google.com'].includes(String(c.iss)) && c.aud === GOOGLE_CLIENT_ID && Number(c.exp) * 1000 > Date.now() && c.nonce === a.nonce
  if (!right || typeof c.sub !== 'string' || !c.sub) { console.error('The Google token does not belong to this login'); return null }
  return { sub: c.sub, email: c.email_verified === true ? cleanEmail(String(c.email ?? '')) : '', name: String(c.name ?? '').slice(0, 60) }
}
