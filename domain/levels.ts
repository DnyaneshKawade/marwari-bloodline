import { later } from './language.ts'

/** What a member has added, counted from the records. "Confirmed" and "verified" always mean by somebody else. */
export type Work = { horses: number; full: number; parents: number; dna: number; shows: number; answers: number }

/** Points for each kind of work. The first two need nobody's check, so together they stop at UNCHECKED_MOST. */
export const WAYS = [
  { key: 'horses', each: 10, checked: false, name: later('A horse with a photo') },
  { key: 'full', each: 5, checked: false, name: later('Birth date, sire and dam of that horse') },
  { key: 'parents', each: 10, checked: true, name: later('A sire or dam confirmed by its owner or admin') },
  { key: 'dna', each: 20, checked: true, name: later('A DNA report verified by admin') },
  { key: 'shows', each: 15, checked: true, name: later('A show result verified by admin') },
  { key: 'answers', each: 3, checked: true, name: later('An answer to the approval of another member') },
] as const satisfies readonly { key: keyof Work; each: number; checked: boolean; name: string }[]
export const UNCHECKED_MOST = 150

/** The first levels are near, so that a new member soon reaches one. From the fourth on, checked records are needed. */
export const LEVELS = [
  { from: 0, name: later('Beginner') }, { from: 30, name: later('Contributor') }, { from: 100, name: later('Active contributor') },
  { from: 300, name: later('Top contributor') }, { from: 800, name: later('Elite contributor') },
] as const

export const BADGES = [
  { key: 'horses', need: 1, name: later('First horse') }, { key: 'horses', need: 10, name: later('Ten horses') }, { key: 'parents', need: 5, name: later('Bloodline keeper') },
  { key: 'dna', need: 1, name: later('First DNA report') }, { key: 'shows', need: 1, name: later('First show result') }, { key: 'answers', need: 10, name: later('Helping hand') },
] as const satisfies readonly { key: keyof Work; need: number; name: string }[]

export const pointsOf = (w: Work) => {
  const sum = (checked: boolean) => WAYS.filter(x => x.checked === checked).reduce((n, x) => n + w[x.key] * x.each, 0)
  return Math.min(UNCHECKED_MOST, sum(false)) + sum(true)
}
/** The level reached with these points, and the next one with the share of the way to it. */
export function levelOf(points: number) {
  const at = LEVELS.findLastIndex(l => points >= l.from), next = LEVELS[at + 1] ?? null
  return { at, name: LEVELS[at].name, points, next: next && { name: next.name, left: next.from - points, done: points - LEVELS[at].from, all: next.from - LEVELS[at].from } }
}
export const earned = (w: Work) => BADGES.filter(b => w[b.key] >= b.need)
