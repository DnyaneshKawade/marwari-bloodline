// What can be wrong with the environment variables, in words that say how to put it right. Never repeats a secret.
import { cleanPhone } from './password.ts'

const GOOGLE_NAMES = ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_TEST_URL']

type Env = Record<string, string | undefined>
export function setupProblems(env: Env): string[] {
  const out: string[] = [], url = env.DATABASE_URL ?? ''
  if (!url.trim()) out.push('DATABASE_URL is missing. Add it under Environment Variables.')
  else if (url !== url.trim() || /\s/.test(url)) out.push('DATABASE_URL has a space or a line break in it. Remove it.')
  else if (/^["']|["']$/.test(url)) out.push('DATABASE_URL has quote marks around it. Remove them.')
  else if (!/^postgres(ql)?:\/\//.test(url)) out.push('DATABASE_URL must start with postgresql:// and hold nothing before it. The https:// project address is not the right one.')
  else if (/YOUR-|NAYA_PASSWORD|[[\]]/.test(url)) out.push('DATABASE_URL still has the placeholder. Put the real database password there, without the [ ] brackets.')
  else if ((url.match(/@/g) ?? []).length !== 1 || /[#?/]/.test(url.replace(/^\w+:\/\//, '').split('@')[0])) out.push('The database password in DATABASE_URL has a character such as @ # / or ?. Set a new password of letters and numbers only.')
  else if (/@db\.[a-z0-9]+\.supabase\.co/.test(url)) out.push('DATABASE_URL is the direct connection, which Vercel cannot reach. Use the Transaction pooler address, port 6543.')
  else if (/pooler\.supabase\.com/.test(url) && !/:6543\/postgres/.test(url)) out.push('DATABASE_URL must end with :6543/postgres.')
  else if (/pooler\.supabase\.com/.test(url) && !/^postgres(ql)?:\/\/postgres\.[a-z0-9]+:[^@]+@/.test(url)) out.push('The user in DATABASE_URL must be postgres.<project id>, followed by : and the password.')
  if (!cleanPhone(env.ADMIN_PHONE ?? '')) out.push('ADMIN_PHONE must be a 10-digit Indian mobile number.')
  if ((env.ADMIN_PASSWORD ?? '').length < 10) out.push('ADMIN_PASSWORD must have at least 10 characters.')
  return out
}
/** Why the Google button is not shown, or null when it can be. Google login is optional, so this never stops the site. */
export function googleProblem(env: Env): string | null {
  const id = env.GOOGLE_CLIENT_ID ?? '', secret = env.GOOGLE_CLIENT_SECRET ?? ''
  if (!id || !secret) {
    const odd = Object.keys(env).filter(k => /google|client_?(id|secret)/i.test(k) && env[k] && !GOOGLE_NAMES.includes(k))
    if (odd.length) return `Rename ${odd.map(k => JSON.stringify(k)).join(' and ')}: the names must be exactly GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.`
    return id ? 'GOOGLE_CLIENT_SECRET is missing.' : secret ? 'GOOGLE_CLIENT_ID is missing.' : 'GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are not set for Production.'
  }
  if (id.startsWith('GOCSPX-') || /\.apps\.googleusercontent\.com\s*$/.test(secret)) return 'The client ID and the client secret are swapped.'
  if (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(id)) return 'GOOGLE_CLIENT_ID must end with .apps.googleusercontent.com, with nothing before or after it, not even a space.'
  return /\s/.test(secret) ? 'GOOGLE_CLIENT_SECRET has a space or a line break in it.' : null
}
/** Why no codes can be sent by email, or null when they can. The site works without them, with Google and passwords. */
export function mailProblem(env: Env): string | null {
  const user = (env.MAIL_USER ?? '').trim(), pw = (env.MAIL_PASSWORD ?? '').replace(/\s/g, '')
  if (!user || !pw) return user ? 'MAIL_PASSWORD is missing.' : pw ? 'MAIL_USER is missing.' : 'MAIL_USER and MAIL_PASSWORD are not set for Production.'
  if (!/^[^\s@]+@(gmail|googlemail)\.com$/i.test(user)) return 'MAIL_USER must be a full Gmail address, such as name@gmail.com.'
  return /^[a-z]{16}$/i.test(pw) ? null : 'MAIL_PASSWORD must be the app password of 16 letters from myaccount.google.com/apppasswords, not the password of the Gmail account.'
}
/** Why the database refused, for the reasons that a wrong setting causes. */
export function connectionProblem(e: { code?: string; message?: string }) {
  if (e.code === '28P01' || /password authentication|SASL/i.test(e.message ?? '')) return 'The database password is wrong. Reset it in Supabase and put the new one in DATABASE_URL.'
  if (/tenant or user not found/i.test(e.message ?? '')) return 'Supabase does not know this user or region. Copy the Transaction pooler address again from Connect.'
  if (e.code === 'ENOTFOUND') return 'The database host does not exist. Copy the Transaction pooler address again from Connect.'
  return `The database did not answer (${e.code ?? 'no code'}: ${e.message ?? ''}). Check that the Supabase project is running and not paused.`
}
