/** How much of the studbook one reader can open in a day. A person who browses never comes near this; a program that copies does within minutes. */
export type Kind = 'horse' | 'list'
export type Reader = 'member' | 'fresh' | 'visitor'
/** Different horses, and different pages of lists. Many phones in India share one address, so a visitor over the limit is asked to log in and never blocked. */
export const A_DAY: Record<Reader, Record<Kind, number>> = { member: { horse: 300, list: 200 }, fresh: { horse: 100, list: 80 }, visitor: { horse: 60, list: 60 } }
/** An account that opened without admin starts with the smaller limit for so many days. */
export const FRESH_DAYS = 7
/** From here on admin is told about a member. */
export const TELL_AT: Record<Kind, number> = { horse: 120, list: 100 }
/** The same for a member whose number admin has not checked. */
export const TELL_EARLY: Record<Kind, number> = { horse: 60, list: 50 }
/** Searches while typing, in a minute. */
export const A_MINUTE = 90
/** For so many days it is kept who opened what. */
export const KEPT_DAYS = 8

/** Counts in memory how often each key came in the last minute. Every copy of the server counts for itself, which is enough against a program that asks without a pause. */
export function perMinute(most: number) {
  let began = 0, seen = new Map<string, number>()
  return (key: string, now = Date.now()) => {
    if (now - began >= 60_000) { began = now; seen = new Map() }
    const n = (seen.get(key) ?? 0) + 1
    seen.set(key, n)
    return n <= most
  }
}
