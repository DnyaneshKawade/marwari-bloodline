import { later } from './language.ts'

/** Why a horse is shown to a member. The words say it, so that nobody has to guess. */
export type Why = 'foal' | 'sire' | 'dam'
export const WHY: Record<Why, string> = { foal: later('Foal of {name}'), sire: later('Same sire as {name}'), dam: later('Same dam as {name}') }
/** How much a horse tells about what a member likes: one they saved more than one they own, that more than one they only opened. */
export const WEIGHT = { saved: 3, own: 2, opened: 1 } as const
/** Discover brings so many horses at a time. */
export const STEP = 12
/** From so many horses Discover chooses, besides the relatives. More than twice what one page can show. */
export const READ = 3000
/** How many horses are asked for by ?n=: whole steps, so that each step counts once towards the daily limit. */
export const wanted = (n: unknown) => { const x = Math.trunc(Number(n)); return Number.isFinite(x) && x > STEP ? Math.min(1200, Math.ceil(x / STEP) * STEP) : STEP }

/** One or two letters for a farm without a photo: the first of the first two words. A letter keeps its vowel sign, as in Hindi. */
export function letters(name: string) {
  const cut = new Intl.Segmenter('hi', { granularity: 'grapheme' })
  return name.split(/\s+/).map(w => w.replace(/^[^\p{L}\p{N}]+/u, '')).filter(Boolean).slice(0, 2).map(w => [...cut.segment(w)][0].segment.toUpperCase()).join('')
}
/** The same name always gets the same of n colours. */
export const shade = (name: string, n: number) => [...name].reduce((a, c) => (a * 31 + c.codePointAt(0)!) >>> 0, 7) % n
