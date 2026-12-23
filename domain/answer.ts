import type { Hit, Status } from './types.ts'

/** What the assistant answers. */
export type Row = { id: number; name: string; photo: string | null; colour: string; small: string; link: boolean; status?: Status | 'held'; /** A farm or member and not a horse. */ person?: boolean; href?: string }
export type Answer = {
  hinglish: boolean; say: string[]; rows: Row[]
  /** The horse, or the farm or member, that "uska" or "its" means in the next question. */
  about?: { id: number; name: string }; who?: { id: number; name: string }
  /** Horses or people to choose from, each with the question asked again for exactly that one. */
  choices?: { h: Hit; q: string }[]; people?: { row: Row; q: string }[]
  /** Details one below the other; two horses stand side by side under their names. */
  facts?: { label: string; values: string[] }[]; heads?: string[]
  call?: { phone: string; name: string }; map?: string
  more?: string; examples?: boolean
  /** The answer is a list that the next question can narrow, and where this one goes on. */
  list?: boolean; next?: number
}
export const cap = (s: string) => s && s[0].toUpperCase() + s.slice(1)
export const count = (n: number, one: string, many = one + 's') => `${n.toLocaleString('en-IN')} ${n === 1 ? one : many}`
export const day = (d: Date | string) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: typeof d === 'string' ? 'UTC' : 'Asia/Kolkata' })
