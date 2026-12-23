import type { Language } from './language.ts'

export const NOTICE_MAX = 200
/** At most this many stand on a page at once, the newest first. */
export const NOTICES_SHOWN = 2
/** The cookie in which the browser of a visitor keeps the notices that were closed. Members have theirs in the database. */
export const CLOSED_COOKIE = 'closed-notices'

export type Body = { en: string; hi: string } & Partial<Record<Language, string>>
/** Languages whose readers mostly read Hindi too get Hindi when their own is missing. The others get English. */
const NEAR_HINDI: Language[] = ['mr', 'pa', 'gu']
export function wordsFor(body: Body, l: Language): { lang: Language; text: string } {
  const own = body[l]
  if (own) return { lang: l, text: own }
  return NEAR_HINDI.includes(l) ? { lang: 'hi', text: body.hi } : { lang: 'en', text: body.en }
}
export const stage = (n: { from_day: string; to_day: string }, today: string) => n.to_day < today ? 'Ended' : n.from_day > today ? 'Not started' : 'Showing now'
/** The ids in the cookie, whatever a browser sends. */
export const readClosed = (v: string | undefined) => (v ?? '').split('.').filter(x => /^[1-9]\d{0,8}$/.test(x)).slice(-50).map(Number)
export const addClosed = (v: string | undefined, id: number) => [...readClosed(v).filter(x => x !== id), id].slice(-50).join('.')
