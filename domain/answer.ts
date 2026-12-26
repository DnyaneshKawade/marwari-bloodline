import type { Hit, Status } from './types.ts'

/** What the assistant answers. */
export type Row = { id: number; name: string; photo: string | null; colour: string; small: string; link: boolean; status?: Status | 'held'; /** A farm or member and not a horse. */ person?: boolean; href?: string }
export type Answer = {
  hinglish: boolean; say: string[]; rows: Row[]
  /** The horse, or the farm or member, that "uska" or "its" means in the next question. */
  about?: { id: number; name: string }; who?: { id: number; name: string }
  /** Horses or people to choose from, each with the question asked again for exactly that one. */
  choices?: { h: Hit; q: string }[]; people?: { row: Row; q: string }[]
  /** Two horses side by side under their names. */
  facts?: { label: string; values: string[] }[]; heads?: string[]
  /** The answer tells all about one horse, farm or member, in several paragraphs. */
  story?: boolean
  /** phone: only for admin. For others the number is asked for at the tap. */ call?: { farm: number; phone?: string; name: string }; map?: string
  more?: string; examples?: boolean
  /** The answer is a list that the next question can narrow, and where this one goes on. */
  list?: boolean; next?: number
}
export const cap = (s: string) => s && s[0].toUpperCase() + s.slice(1)
export const count = (n: number, one: string, many = one + 's') => `${n.toLocaleString('en-IN')} ${n === 1 ? one : many}`
export const day = (d: Date | string) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: typeof d === 'string' ? 'UTC' : 'Asia/Kolkata' })

/** A name inside a sentence that opens its page. The marks are characters that no keyboard has, and they are taken out of typed text. */
const [OPEN, MID, CLOSE] = ['\uE000', '\uE001', '\uE002'], MARKS = /[\uE000-\uE002]/g
export const plain = (typed: string) => typed.replace(MARKS, '')
export const horseLink = (h: { id: number; name: string; late?: boolean | null }) => `${OPEN}/horse/${h.id}${MID}${plain((h.late ? 'Late ' : '') + h.name)}${CLOSE}`
/** Only a member has a page to open. */
export const farmLink = (p: { id: number; name: string; farm?: string | null; member: boolean | null }, whole = false) => `${p.member ? `${OPEN}/farm/${p.id}${MID}${plain(p.farm || p.name)}${CLOSE}` : plain(p.farm || p.name)}${whole && p.farm && p.name ? ` (${plain(p.name)})` : ''}`
export type Part = { text: string; to?: string }
/** A sentence cut into text and links. Only pages of a horse or a farm can be a link. */
export const partsOf = (say: string): Part[] => say.split(/(\uE000[^\uE002]*\uE002)/).filter(Boolean).map(s => {
  const m = /^\uE000(\/(?:horse|farm)\/\d{1,10})\uE001([^\uE001]*)\uE002$/.exec(s)
  return m ? { text: m[2], to: m[1] } : { text: plain(s) }
})
/** The sentence without the links that `closed` names, because their page is not open to everybody. */
export const unlink = (say: string, closed: Set<string>) => partsOf(say).map(p => p.to && !closed.has(p.to) ? `${OPEN}${p.to}${MID}${p.text}${CLOSE}` : p.text).join('')
/** "A, B aur C" */
export const together = (l: string[], hi: boolean) => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} ${hi ? 'aur' : 'and'} ${l.at(-1)}`
/** Typed text of several lines inside an answer, not too long. */
export const quote = (typed: string, most = 300) => `“${plain(typed).replace(/\s+/g, ' ').slice(0, most).trim()}${typed.length > most ? '...' : ''}”`
