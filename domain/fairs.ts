import { days } from './breeding.ts'

export type Fair = { id: number; name: string; place: string; state: string; from_day: string; to_day: string; note: string }
/** A result can be given to a fair from its first day on. */
export const hasBegun = (f: { from_day: string }, now: string) => f.from_day <= now
/** Those to come or still running, the next one first, and then those that are over, the last one first. */
export function inOrder<F extends Fair>(all: F[], now: string) {
  const coming = all.filter(f => f.to_day >= now).sort((a, b) => a.from_day.localeCompare(b.from_day)), over = all.filter(f => f.to_day < now).sort((a, b) => b.from_day.localeCompare(a.from_day))
  return { coming, over }
}
/** The days of one fair, or null when they make no sense. A fair lasts a month at most. */
export const daysWork = (from: string, to: string) => from <= to && days(from, to) <= 31
