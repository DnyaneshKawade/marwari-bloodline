import { isColour, isWish, readWish, type Place, type Wish } from './find.ts'
import { key, set } from './words.ts'

/** Reads the questions that are not about one horse: a farm or member, lists of them, one's own records, and what admin wants to know. Knows no facts and decides no rights. */

/** What people ask how to do. */
export type Help = 'register' | 'add' | 'sell' | 'verify' | 'photo' | 'claim' | 'password' | 'stud' | 'covering' | 'edit' | 'report' | 'dna' | 'notify' | 'language' | 'contact' | 'site'
const HELP: [RegExp, Help][] = [[/\bpassword\b/, 'password'], [/\b(?:bech\w*|sell|sold|transfer|malik badal\w*|owner (?:badal\w*|change)|change (?:the )?owner|becha)\b/, 'sell'], [/\bdna\b/, 'dna'], [/\b(?:photos?|pictures?|image|tasveer)\b/, 'photo'], [/\b(?:claim|mera hai|is mine)\b/, 'claim'], [/\b(?:covering|coverlist)\b/, 'covering'], [/\bstud (?:service|fee)\b/, 'stud'], [/\bnotifications?\b/, 'notify'], [/\b(?:language|bhasha|hindi)\b/, 'language'], [/\b(?:galti|galat|mistake|wrong|report)\b/, 'report'], [/\b(?:verif\w*|approve\w*|confirm\w*)\b/, 'verify'], [/\b(?:contact|contactno|number)\b/, 'contact'], [/\b(?:edit|badl\w*|change|update|sudhar\w*)\b/, 'edit'],
  [/\b(?:add|dal\w*|daal\w*|list|listedby|register\w*) .*\b(?:horse|ghod\w*|foal|bachcha)\b|\b(?:horse|ghod\w*|foal|bachcha)\b.*\b(?:add|dal\w*|daal\w*|list|listedby|register\w*)\b/, 'add'], [/\b(?:register|registration|join|sign ?up|account|member)\b/, 'register']]
/** "Ghoda kaise add karu?", "How do I sell a horse?" */
export function readHelp(words: string[]): Help | null { const text = words.join(' '); if (/^(?:ye|yeh|this|what is this|what is the)? ?(?:website|site|app|studbook|marwari studbook)(?: kya| hai| ka| is| for| kaam)*$|what is (?:this|marwari studbook)/.test(text)) return 'site'; return /\bkaise\b|\bkese\b|\bhow (?:to|do i|can i|do we|can we)\b|\bkya karu\b/.test(text) ? HELP.find(h => h[0].test(text))?.[1] ?? null : null }

export type Topic = 'contact' | 'email' | 'login' | 'joined' | 'status' | 'place' | 'horses' | 'listed' | 'past' | 'approvals' | 'reports' | 'notes' | 'shows' | 'summary'
export type More =
  | { do: 'person'; topics: Topic[]; wish: Wish }
  | { do: 'farms'; place: Place[] }
  | { do: 'members'; place: Place[]; status?: 'new' | 'active' | 'blocked'; days?: number; silent?: boolean }
  | { do: 'mine'; what: 'approvals' | 'summary' } | { do: 'mine'; what: 'horses'; wish: Wish }
  | { do: 'waiting' } | { do: 'storage' } | { do: 'backup' } | { do: 'duplicates' } | { do: 'reports' }
  | { do: 'shows'; year?: number } | { do: 'infoal' } | { do: 'activity'; days: number } | { do: 'help'; about: Help } | { do: 'count' } | { do: 'newest'; days?: number }

const HORSES = set('horse horses ghoda ghode ghodo ghodon ghodi ghodiyan ghodiyon stallion stallions mare mares colt colts filly fillies animals janwar'), YOUNG = set('newest latest recent recently naya naye nayi new')
const FARM = set('farm farms stud studs studfarm studfarms stable stables breeder breeders'), MEMBER = set('member members user users account accounts sadasya log people breeders owners maliko malikon')
/** Compared as they are written, because "Meera" is a name. */
const MINE = new Set('mera mere meri my mine apna apne apni hamare hamara hamari'.split(' ')), WAITING = set('approval approvals approve pending waiting baki baaki request requests')
const LOGIN = set('login logged logins online active'), MAIL = set('email emails mail gmail'), JOINED = set('joined join jude juda judi juda jura jure judne'), BLOCKED = set('block blocked blok band'), NOTES = set('note notes'), REPORTS = set('report reports shikayat complaint complaints galti galtiyan')
const MOST = set('sabse most top zyada jyada biggest largest bada bade'), COUNT = set('kitne kitni kitna total count many number kul')
/** Words of these questions that can never be the name of a farm or a person. */
const OWN = new Set([...HORSES, ...YOUNG, ...FARM, ...MEMBER, ...MINE, ...WAITING, ...LOGIN, ...MAIL, ...JOINED, ...BLOCKED, ...NOTES, ...REPORTS, ...MOST, ...COUNT, ...set('storage backup database space duplicate duplicates aaj kal today yesterday hafta hafte haftey week weeks month months mahina mahine din days day achha acha achhe best badhiya famous mashhur kaise kese kare karu karun karna how aakhri akhri last aaya aaye ayi approved verified kab since details studbook site website marwari register registered added dale daale dala')])

const DAYS: [RegExp, (n: number) => number][] = [[/\b(\d{1,3}) (?:din|days?)\b/, n => n], [/\b(\d{1,2}) (?:haft[aei]|weeks?)\b/, n => n * 7], [/\b(\d{1,2}) (?:mahin[aei]|months?)\b/, n => n * 30], [/\b(?:aaj|today)\b/, () => 1], [/\b(?:kal|yesterday)\b/, () => 2], [/\b(?:haft[aei]|week)\b/, () => 7], [/\b(?:mahin[aei]|month)\b/, () => 30]]
export function daysIn(words: string[]) { const text = words.join(' '); for (const [r, f] of DAYS) { const m = r.exec(text); if (m) return f(+(m[1] ?? 1)) } return undefined }

const LONGEST = 4
/** Runs of words that may be a farm or a person. known: a word of the assistant's own language. */
export function possiblePeople(words: string[], known: (w: string) => boolean) {
  const all = new Set<string>(), free = (w: string) => !known(w) && (w.startsWith('mee') || !OWN.has(key(w))) && !/^\d+$/.test(w)
  words.forEach((w, i) => { for (let n = 1; n <= LONGEST && i + n <= words.length && free(words[i + n - 1]) && free(w); n++) all.add(words.slice(i, i + n).join(' ')) })
  return [...all].slice(0, 24)
}

/** person: the run of words that names somebody, when there is one. A question about a horse that is in the register never comes here. */
export function readMore(words: string[], person: string | null, places: (name: string, sure: boolean) => Place[]): More | null {
  const k = words.map(key), has = (s: Set<string>) => k.some(w => s.has(w)), is = (...w: string[]) => w.some(x => k.includes(key(x))), text = ` ${words.join(' ')} `
  const run = person?.split(' ') ?? [], at = person ? words.findIndex((_, i) => run.every((w, j) => words[i + j] === w)) : -1
  const { wish } = readWish(words, i => at >= 0 && i >= at && i < at + run.length, places), days = daysIn(words)
  const help = person ? null : readHelp(words)
  if (help) return { do: 'help', about: help }
  if (is('password', 'price', 'saleprice', 'onsale', 'transfer', 'kimat', 'daam')) return null
  if (person) {
    const topics: Topic[] = []
    const add = (t: Topic, when: boolean) => { if (when) topics.push(t) }
    add('contact', is('contactno')); add('email', has(MAIL)); add('login', has(LOGIN) || / (?:kab|last|aakhri baar|akhri baar) (?:aaya|aaye|ayi|aaya tha|seen|visit)/.test(text)); add('joined', has(JOINED) || / (?:kab se|since when|member since)\b/.test(text))
    add('status', has(BLOCKED) || is('approved', 'status') || / approve (?:kiya|hua|hai)/.test(text)); add('approvals', has(WAITING) && !is('approved') && !topics.includes('status')); add('reports', has(REPORTS)); add('notes', has(NOTES)); add('place', is('kahan', 'kaha', 'where', 'location', 'address', 'pata', 'jagah', 'district', 'gaon'))
    add('listed', is('listedby', 'dale', 'daale', 'added', 'dala')); add('past', is('pastowners', 'beche', 'becha', 'sold', 'earlier', 'pehle')); add('shows', is('showrecord'))
    if (!topics.length && (has(HORSES) || isWish(wish) || is('kitne', 'owns', 'own', 'owner'))) topics.push('horses')
    return { do: 'person', topics: topics.length ? topics : ['summary'], wish }
  }
  if (is('storage', 'database') || /\bspace\b/.test(text)) return { do: 'storage' }
  if (is('backup', 'backups')) return { do: 'backup' }
  if (is('duplicate', 'duplicates')) return { do: 'duplicates' }
  if (words.some(w => MINE.has(w)) && !is('naam')) { if (has(WAITING)) return { do: 'mine', what: 'approvals' }; if (has(HORSES) || wish.type.length) return { do: 'mine', what: 'horses', wish }; if (is('farm', 'profile', 'summary', 'page', 'account')) return { do: 'mine', what: 'summary' } }
  if (/ (?:kya(?: kya)? hua|what happened|activity) /.test(text)) return { do: 'activity', days: days ?? 1 }
  if (is('contactno') && wish.place.length) return { do: 'farms', place: wish.place }
  const people = has(MEMBER) || k.some(w => FARM.has(w) && w !== 'stud') && !wish.stud && !is('fee', 'fees', 'charge', 'charges'), horses = has(HORSES)
  if (is('member', 'members', 'user', 'users', 'account', 'accounts', 'sadasya', 'log', 'kisne', 'kaun', 'who') && (has(BLOCKED) || has(LOGIN) || has(YOUNG) && !horses || has(JOINED) || has(WAITING) && is('member', 'members')))
    return { do: 'members', place: wish.place, ...(has(BLOCKED) && { status: 'blocked' as const }), ...(has(WAITING) && { status: 'new' as const }), ...(has(LOGIN) && / (?:nahi|nahin|not|never|inactive) /.test(text) && { silent: true }), ...(days && { days }) }
  if (has(REPORTS) && !is('dna')) return { do: 'reports' }
  if (has(WAITING) || / (?:kya kaam|what is left|to do) /.test(text)) return { do: 'waiting' }
  if (horses && (has(MOST) || is('kitne')) && (is('owner', 'owners', 'owns', 'farm', 'member', 'kisne', 'who') && has(MOST)) && wish.sort !== 'foals') return { do: 'farms', place: wish.place }
  if (people && (!horses || is('kitne') && !is('ghode', 'horses'))) return is('members', 'member', 'users') && !wish.place.length && has(COUNT) ? { do: 'count' } : { do: 'farms', place: wish.place }
  if (is('showrecord')) { const y = words.find(w => /^(?:19|20)\d\d$/.test(w)); return { do: 'shows', ...(y && { year: +y }) } }
  if (is('infoal')) return { do: 'infoal' }
  const bare = !wish.type.length && !wish.colour.length && !wish.place.length && !wish.sort && !wish.stud && !wish.dna && !wish.age && !wish.born && !wish.height && !wish.fee
  if (horses && (has(YOUNG) || days && is('add', 'added', 'dale', 'daale', 'jude', 'register', 'registered', 'aaye')) && !wish.sort) return { do: 'newest', ...(days && { days }) }
  if (is('photo', 'photos', 'studbook', 'ghode', 'horses') && has(COUNT) && bare) return { do: 'count' }
  return null
}
/** "Pali" or "Kala" beside nothing else is a place or a colour, and not the farm that is called so. */
export const plainWord = (run: string, words: string[], places: (name: string, sure: boolean) => Place[]) => {
  if (run.includes(' ') || !isColour(run) && !places(run, true).length) return false
  const next = words[words.indexOf(run) + 1] ?? ''
  return !/^(?:stud|farm|stables?|ji|sir|sahab|sahib|singh)$/.test(next)
}
