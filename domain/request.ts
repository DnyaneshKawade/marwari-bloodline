import { MIN_MARE_DAYS, ageOn, days, today, type Birth } from './breeding.ts'

/** What keeps requests for a covering from becoming spam: so many without an answer at once, so many in a day, and so many days until a declined one may be repeated. */
export const LIMITS = { open: 10, day: 10, again: 30 }
/** How far ahead a covering can be asked for, in days. */
export const AHEAD = 400

/** Only a grown, living mare can be covered. An unknown birth date does not stop it. */
export function canBeCovered(h: Birth & { sex: string; late: boolean; hold: string | null }, on = today()) {
  const age = ageOn(h, on)
  return h.sex === 'female' && !h.late && !h.hold && (age === null || age >= MIN_MARE_DAYS)
}
/** An empty day is fine: the owners agree on it later. */
export const dayWorks = (day: string | null, now = today()) => !day || (days(now, day) >= 0 && days(now, day) <= AHEAD)
