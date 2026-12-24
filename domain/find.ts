/** Reads the conditions in a question: type, colour, place, age, height, stud service and its fee. Knows no horses, so it can be tested without a database. */
import { colourName } from './colours.ts'
import { HEIGHT } from './height.ts'
import { KINDS, type Kind } from './search.ts'
import { rupees } from './stud.ts'
import { key, set } from './words.ts'

export type Place = { state: string; district?: string; taluka?: string }
export type Range = { from?: number; to?: number }
export const SORTS = { tallest: ['tallest first', 'sabse lambe pehle'], shortest: ['shortest first', 'sabse chhote kad wale pehle'], oldest: ['oldest first', 'sabse badi umar wale pehle'], youngest: ['youngest first', 'sabse kam umar wale pehle'], cheapest: ['lowest charge first', 'sabse kam fee wale pehle'], dearest: ['highest charge first', 'sabse zyada fee wale pehle'], foals: ['most recorded foals first', 'sabse zyada bachchon wale pehle'] } as const
export type Sort = keyof typeof SORTS
/** Inside one list any choice may fit; everything else must fit together. Heights in inches, and fees and prices in rupees, include both ends. A price is only of horses for sale. Age is in months and leaves out `to`. */
export type Wish = { type: Kind[]; colour: string[]; place: Place[]; age?: Range; born?: Range; height?: Range; fee?: Range; price?: Range; stud?: boolean; sale?: boolean; dna?: boolean; sort?: Sort; q?: string }
export const NO_WISH: Wish = { type: [], colour: [], place: [] }
export const isWish = (w: Wish) => Object.values(w).some(v => Array.isArray(v) ? v.length > 0 : v !== undefined)

const TYPE: Record<string, Kind> = {}
for (const [kind, words] of [['stallion', 'stallion stallions stalion stalions'], ['mare', 'mare mares ghodi ghodiyan ghodiyon ghodiya'], ['colt', 'colt colts bachhera bachhere'], ['filly', 'filly fillies bachheri'], ['gelding', 'gelding geldings khassi']] as [Kind, string][]) for (const w of set(words)) TYPE[w] = kind
const COLOUR: [RegExp, string[]][] = ([
  ['(lal|red) (ablak|and white|safed)|brown and white|skewbald', 'skewbald'], ['(kala|kale|kali) (ablak|safed|aur safed)|black and white|black white|ablak|ablakh|piebald', 'piebald'],
  ['dark bay', 'dark-bay'], ['flea biten( grey| gray)?', 'flea-bitten'], ['dark brown|brown|bhura|bhure|bhuri', 'brown'], ['black|kala|kale|kali', 'black'], ['white|safed|safaid|nukra|nukara|nukre', 'white'],
  ['bay|kumed|kumaid|kumait|kumet', 'bay'], ['chestnut|chesnut|mahua|mahuva', 'chestnut'], ['grey|gray|nila|nile|nili|nela', 'grey'], ['sanjab|sanjaab', 'sanjab'], ['chamba', 'chamba'], ['palomino', 'palomino'], ['dun', 'dun'], ['red|lal', 'bay chestnut'],
] as [string, string][]).map(([w, ids]) => [new RegExp(`^(?:${w.split(' ').map(key).join(' ')})$`), ids.split(' ')])
const UNITS: Record<string, [keyof Pick<Wish, 'age' | 'height' | 'fee'>, number]> = {}
for (const [words, what, times] of [['inch inches', 'height', 1], ['cm', 'height', 1 / 2.54], ['hand hands hath', 'height', 4], ['saal sal varsh year years yr yrs baras', 'age', 12], ['month months mahine mahina mahino', 'age', 1], ['rs rupee rupees rupaye rupay rupaiye', 'fee', 1]] as [string, keyof Pick<Wish, 'age' | 'height' | 'fee'>, number][]) for (const w of set(words)) UNITS[w] = [what, times]
const TIMES: Record<string, number> = { hazar: 1000, hajar: 1000, thousand: 1000, lakh: 100_000, lac: 100_000, lakhs: 100_000 }
const ABOUT: [Set<string>, 'age' | 'height' | 'fee' | 'born'][] = [[set('height unchai oonchai uchai lambai kad tall taller lamba lambe lambi uncha unche unchi shorter'), 'height'], [set('fee fees charge charges covering stud price rate kimat keemat rupees'), 'fee'], [set('age umar umr old older younger'), 'age'], [set('born paida janam janm'), 'born']]
const LESS = set('kam niche neeche andar chhota chhote chhoti under below younger shorter less pehle before'), MORE = set('zyada jyada jada adhik upar bada bade badi uncha unche unchi lamba lambe lambi over above more older taller baad after plus')
const FILL = set('ki ke ka ki the a an old age umar height fee than hai or ya usse aur and')
const num = (w: string | undefined) => w !== undefined && /^\d+(?:\.\d+)?$/.test(w) ? +w : null

export type Read = { wish: Wish; used: Set<number>; types: number[] }
/** named: this word belongs to the name of a horse. places: the places with this name; `sure` is false for small places, which count only after "in" or before "mein". */
export function readWish(words: string[], named: (i: number) => boolean, places: (name: string, sure: boolean) => Place[]): Read {
  const k = words.map(key), used = new Set<number>(), types: number[] = [], wish: Wish = { type: [], colour: [], place: [] }, free = (i: number, n = 1) => { for (let j = i; j < i + n; j++) if (j >= k.length || used.has(j) || named(j)) return false; return true }
  const take = (i: number, n = 1) => { for (let j = i; j < i + n; j++) used.add(j) }, add = <T>(list: T[], x: T) => { if (!list.some(y => JSON.stringify(y) === JSON.stringify(x))) list.push(x) }
  const text = k.join(' '), has = (r: RegExp) => r.test(` ${text} `)

  const covering = k.some(w => /^(?:covering|stud|fe|fes|charge|charges|breding|coverlist)$/.test(w)), selling = k.includes(key('onsale')) || k.includes(key('saleprice'))
  // Numbers: "25000 tak", "62 se 64 inch", "under 5 years", "after 2018".
  for (let i = 0; i < k.length; i++) {
    const read = (at: number) => { let v = num(words[at]), j = at + 1, big = false; if (v === null || !free(at)) return null; if (Object.hasOwn(TIMES, k[j] ?? '')) { v *= TIMES[k[j]]; j++; big = true } const unit = Object.hasOwn(UNITS, k[j] ?? '') ? UNITS[k[j]] : undefined; return { v, end: unit ? j + 1 : j, unit, big } }
    const a = read(i)
    // A phone number is no charge, and too large for the database.
    if (!a || a.v > 1e8) continue
    let end = a.end, b = /^(?:se|to|and|aur|or|ya|by)$/.test(k[end] ?? '') ? read(end + 1) : null
    if (b && b.v < a.v && b.big && !a.big) { a.v *= b.v >= 100_000 ? 100_000 : 1000; b = b.v < a.v ? null : b }
    else if (b?.big && !a.big && a.v < 1000) a.v *= 1000
    if (b && b.v < a.v) b = null
    if (b) end = b.end
    const unit = a.unit ?? b?.unit, before = i && k[i - 1] === 'rs' ? 'fee' as const : undefined
    let what: 'age' | 'height' | 'fee' | 'born' | undefined = unit?.[0] ?? before
    if (!what && !a.big && a.v >= 1980 && a.v <= 2060 && !k.some(w => ABOUT[1][0].has(w))) what = 'born'
    if (!what && a.v >= 1000) what = 'fee'
    if (!what) { let near = 99; k.forEach((w, j) => { for (const [s, x] of ABOUT) if (s.has(w) && Math.abs(j - i) < near && x !== 'born') { near = Math.abs(j - i); what = x } }) }
    if (!what) continue
    const times = unit?.[1] ?? (what === 'age' ? 12 : 1), one = (v: number) => what === 'height' && times === 4 ? Math.floor(v) * 4 + Math.round((v % 1) * 10) : Math.round(v * times * 100) / 100
    // The word that compares stands behind ("5 saal se kam", "25000 tak") or in front ("under 5").
    let j = end, tak = false, less = false, more = false
    while (j < k.length && j < end + 4 && (FILL.has(k[j]) || k[j] === 'se')) j++
    if (k[j] === 'tak') tak = true; else if (LESS.has(k[j] ?? '')) less = true; else if (MORE.has(k[j] ?? '')) more = true
    let p = i - 1
    if (before) p--
    while (p >= 0 && p > i - 5 && /^(?:than|se|the|of|rs|age|or|equal|to|born)$/.test(k[p])) p--
    const front = k[p] ?? ''
    // "taller than 65" compares, and so does "at least"; "kale 5 saal ke" does not.
    if (!tak && !less && !more) { if (/^(?:upto|within|max|maximum|most|up)$/.test(front)) tak = true; else if (/^(?:least|min|minimum|from|since)$/.test(front)) more = true; else if (LESS.has(front)) less = true; else if (MORE.has(front)) more = true; if (tak || less || more) take(p, i - p) } else take(end, j - end + 1)
    if (before) take(i - 1)
    // A horse "older than 2015" was born before it.
    if (what === 'born' && k.some(w => w === 'older' || w === 'younger')) { less = k.includes('older'); more = !less }
    take(i, end - i)
    const from = one(a.v), to = b ? one(b.v) : from
    const strict = less && what !== 'fee', after = more && what === 'born' && !/^(?:from|since)$/.test(front) ? 1 : 0
    // Months of an age run to the end of the year that was named.
    const last = what === 'age' && !strict ? to + times : what === 'born' && strict ? to - 1 : to
    const range: Range = b ? { from, to: last } : tak || less ? { to: last } : more ? { from: from + after } : what === 'fee' ? { to: from } : what === 'height' ? { from, to: from % 1 ? from : from + 0.99 } : { from, to: last }
    if (what === 'height' && (from < HEIGHT.least || from > HEIGHT.most)) continue
    // Nobody asks lakhs for a covering unless they say so.
    const sum = what === 'fee' && !covering && (selling || Math.max(from, to) >= 100_000) ? 'price' as const : what
    if (sum === 'price') wish.sale = true
    wish[sum] = { ...wish[sum], ...range }
    i = end - 1
  }

  const phrase = (words: string, does: () => void) => { const n = words.split(' ').length, w = words.split(' ').map(key); for (let i = 0; i + n <= k.length; i++) if (free(i, n) && w.every((x, j) => x === k[i + j])) { take(i, n); does() } }
  // Which one is the most of something. "sabse zyada" needs to know of what.
  const best = (r: RegExp, sort: Sort) => { const m = r.exec(` ${text} `); if (!m || wish.sort) return; wish.sort = sort; const at = ` ${text} `.slice(0, m.index).split(' ').length - 1; m[0].trim().split(' ').forEach((_, j) => used.add(at + j)) }
  best(/ (?:tal?est|highest|sabse (?:lamb[aei]|unch[aei]|onch[aei]|bade kad(?: ke| ka| wal[aei])?)) /, 'tallest'); best(/ (?:shortest|smal?est|sabse chote kad(?: ke| ka| wal[aei])?) /, 'shortest'); best(/ (?:oldest|eldest|sabse (?:purana|purane|purani|bud+h?[aei]|bad[aei]|umardaraj)) /, 'oldest'); best(/ (?:youngest|newest|sabse (?:chot[aei]|jawan|kam umar(?: ka| ke| ki| wal[aei])?)) /, 'youngest')
  best(/ (?:cheap|sast[aei]|low (?:fe|charge)s?|(?<!se )kam (?:stud |covering )?(?:fe|charge)s?(?: wal[aei]| ka| ke)?|cheapest|lowest (?:stud |covering )?(?:fe|charge)s?|sabse (?:sast[aei]|kam (?:stud |covering )?(?:fe|charge)s?)(?: wal[aei]| ka| ke)?) /, 'cheapest'); best(/ (?:most expensive|highest (?:stud |covering )?(?:fe|charge)s?|sabse (?:mehng[aei]|jyada (?:stud |covering )?(?:fe|charge)s?|zyada (?:stud |covering )?(?:fe|charge)s?)) /, 'dearest')
  // "Sabse sasta" is about the charge, unless horses for sale are meant.
  if (selling && (wish.sort === 'cheapest' || wish.sort === 'dearest')) wish.sale = true
  best(/ (?:top)(?= .*(?:foals|bache|progeny|ofspring))/, 'foals'); best(/ (?:(?:the )?most (?:recorded )?(?:foals|ofspring|progeny|children)|sabse (?:zyada|jyada|jada|adhik) (?:bachch?e|bache|foals|aulad)) /, 'foals')

  for (const s of ['available for stud service', 'available for stud', 'available for covering', 'available for breeding', 'stud service ke liye available', 'stud ke liye available', 'covering ke liye available', 'breeding ke liye available', 'stud service ke liye', 'covering ke liye', 'breeding ke liye', 'stud service', 'at stud', 'for stud', 'available']) phrase(s, () => { wish.stud = true })
  phrase('onsale', () => { wish.sale = true })
  for (const s of ['dna verified', 'dna test', 'dna tested', 'dna confirmed', 'dna ho chuka', 'dna checked', 'dna']) phrase(s, () => { wish.dna = true })

  // The longest colour first, so that "lal ablak" is not taken for red.
  for (const n of [3, 2, 1]) for (let i = 0; i + n <= k.length; i++) if (free(i, n)) { const c = COLOUR.find(([r]) => r.test(k.slice(i, i + n).join(' '))); if (c) { for (const id of c[1]) add(wish.colour, id); take(i, n) } }
  k.forEach((w, i) => { if (free(i) && Object.hasOwn(TYPE, w)) { types.push(i); add(wish.type, TYPE[w]) } })

  const found: Place[] = []
  for (const n of [4, 3, 2, 1]) for (let i = 0; i + n <= k.length; i++) if (free(i, n)) {
    const near = /^(?:in|from|near)$/.test(k[i - 1] ?? '') || /^(?:mein|me|main|mai)$/.test(k[i + n] ?? '') || /^(?:ke|k) (?:pas|nazdik)/.test(k.slice(i + n, i + n + 2).join(' ')), all = places(words.slice(i, i + n).join(' '), !near)
    if (all.length) { found.push(...all); take(i, n) }
  }
  // "Pune, Maharashtra" names one place, and a state decides between two districts of the same name.
  const states = found.filter(p => !p.district), small = found.filter(p => p.district && (!states.some(s => found.some(q => q.district === p.district && q.state === s.state)) || states.some(s => s.state === p.state)))
  for (const p of [...small, ...states.filter(s => !small.some(p => p.state === s.state))]) add(wish.place, p)
  if (!wish.height && !wish.sort && has(/ (?:tal|lamb[ei]|unch[ei]) /)) wish.sort = 'tallest'
  return { wish, used, types }
}

const months = (m: number, hi: boolean) => m % 12 ? `${m} ${hi ? 'mahine' : 'months'}` : `${m / 12} ${hi ? 'saal' : m === 12 ? 'year' : 'years'}`
const span = (r: Range, hi: boolean, show: (n: number) => string, unit = '', more = ['more', 'zyada']) => r.from !== undefined && r.to !== undefined ? r.from === r.to ? show(r.from) + unit : `${show(r.from)} ${hi ? 'se' : 'to'} ${show(r.to)}${unit}` : r.from !== undefined ? hi ? `${show(r.from)}${unit} ya ${more[1]}` : `${show(r.from)}${unit} or ${more[0]}` : hi ? `${show(r.to!)}${unit} tak` : `up to ${show(r.to!)}${unit}`
const plain = (n: number) => String(Math.round(n * 10) / 10)
export const placeName = (p: Place) => [p.taluka, p.district, p.state].filter(Boolean).join(', ')

/** Every condition in words, each with the wish that is left without it. The type is said with the number of horses. */
export function conditions(w: Wish, hi: boolean): { text: string; without: Wish }[] {
  const or = hi ? ' ya ' : ' or ', a = w.age
  return [
    ...w.colour.length ? [{ text: w.colour.map(c => colourName(c, '')).join(or), without: { ...w, colour: [] } }] : [],
    ...w.place.length ? [{ text: w.place.map(placeName).join(or), without: { ...w, place: [] } }] : [],
    ...a ? [{ text: a.from !== undefined && a.to !== undefined ? a.to - a.from === 12 && a.from % 12 === 0 ? hi ? `${a.from / 12} saal ke` : `${a.from / 12} years old` : `${a.from % 12 || a.to % 12 ? months(a.from, hi) : a.from / 12} ${hi ? 'se' : 'to'} ${months(a.to % 12 ? a.to : a.to - 12, hi)}` : a.from !== undefined ? hi ? `${months(a.from, hi)} ya zyada umar` : `${months(a.from, hi)} or older` : hi ? `${months(a.to!, hi)} se kam umar` : `under ${months(a.to!, hi)}`, without: { ...w, age: undefined } }] : [],
    ...w.born ? [{ text: (hi ? 'janm ' : 'born ') + span(w.born, hi, String, '', ['later', 'uske baad']), without: { ...w, born: undefined } }] : [],
    ...w.height ? [{ text: 'height ' + span(w.height.from !== undefined && w.height.to === w.height.from + 0.99 ? { from: w.height.from, to: w.height.from } : w.height, hi, plain, ' inch' + (hi ? '' : 'es')), without: { ...w, height: undefined } }] : [],
    ...w.fee ? [{ text: (hi ? 'covering charge ' : 'covering charge ') + span(w.fee, hi, rupees), without: { ...w, fee: undefined } }] : [],
    ...w.price ? [{ text: `${hi ? 'daam' : 'price'} ${span(w.price, hi, rupees)}`, without: { ...w, price: undefined } }] : [],
    ...w.sale ? [{ text: hi ? 'bikri ke liye' : 'for sale', without: { ...w, sale: undefined, price: undefined } }] : [],
    ...w.stud ? [{ text: hi ? 'stud service ke liye available' : 'available for stud service', without: { ...w, stud: undefined } }] : [],
    ...w.dna ? [{ text: 'DNA verified', without: { ...w, dna: undefined } }] : [],
    ...w.q ? [{ text: hi ? `naam, owner ya farm “${w.q}”` : `name, owner or farm “${w.q}”`, without: { ...w, q: undefined } }] : [],
  ]
}
/** The order of a list in words. */
export const sortName = (w: Wish, hi: boolean) => !w.sort ? '' : w.sale && w.sort === 'cheapest' ? hi ? 'sabse kam daam wale pehle' : 'lowest price first' : w.sale && w.sort === 'dearest' ? hi ? 'sabse zyada daam wale pehle' : 'highest price first' : SORTS[w.sort][hi ? 1 : 0]
/** "3 stallions or colts", "1 horse". */
export const counted = (n: number, w: Wish, hi: boolean) => `${n} ${w.type.length ? w.type.map(t => n === 1 ? KINDS[t].slice(0, -1).toLowerCase().replace('fillie', 'filly') : KINDS[t].toLowerCase()).join(hi ? ' ya ' : ' or ') : hi ? n === 1 ? 'ghoda' : 'ghode' : n === 1 ? 'horse' : 'horses'}`
export const isColour = (word: string) => COLOUR.some(([r]) => r.test(key(word)))
