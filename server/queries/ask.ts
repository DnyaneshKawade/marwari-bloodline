import 'server-only'
import { publicId } from '../../domain/access'
import { cap, farmLink, horseLink, plain, partsOf, together, unlink, type Answer, type Row } from '../../domain/answer'
import { THEIRS, isHinglish, isKnown, isRefused, isRelation, possibleNames, readQuestion, wordsOf, type Ask, type End, type Fact } from '../../domain/ask'
import { plainWord, possiblePeople, readMore } from '../../domain/ask-more'
import { kind, nameKey, today, called, parentsLine } from '../../domain/breeding'
import { colourName } from '../../domain/colours'
import { NO_WISH, conditions, counted, isWish, sortName, type Wish } from '../../domain/find'
import { cm } from '../../domain/height'
import { rupees } from '../../domain/stud'
import { ancestorInEnglish, ancestorInHinglish, descendant, sideways, type Sex } from '../../domain/relation'
import type { Hit, Horse, Me, Node, Status } from '../../domain/types'
import { db } from '../db'
import { placesNamed } from '../place-names'
import { compared, deepFact, storyOf, type Deep } from './ask-horse'
import { aboutPerson, horsesFor, isAdmin, other, ownedBy, peopleLike, peopleNamed, personById, personByPhone, personRow, title, type Who } from './ask-more'
import { ancestorsOf, breederOfHorse, foalsOf, siblingsOf } from './horses'
import { findHorses, hitOf, similar } from './search'

type Found = { id: number; name: string }

const MOST = 8, SHOWN = 12
/** "Unmein se kale" narrows the list of the last question. */
const AMONG = /\b(?:unme|unmein|unmen|inme|inmein|inmen|among (?:them|these|those)|of (?:them|these|those)|sirf|only)\b/i
/** "Sultan ka dada" or "Sultan's paternal grandsire" */
const relative = (name: string, path: string, hinglish: boolean) => hinglish ? `${name} ${ancestorInHinglish(path)}` : `${name}'s ${ancestorInEnglish(path)}`
/** The same without a name: "dada" or "paternal grandsire". */
const relationOnly = (path: string, hinglish: boolean) => hinglish ? ancestorInHinglish(path).replace(/^k[ai] |^ke /, '') : ancestorInEnglish(path)
const WORDS: [RegExp, string, string][] = [
  [/^damsire$|^nana/, 'The damsire is the sire of the dam: the grandfather on the mother\'s side.', 'Damsire matlab maa ka baap, yaani nana.'],
  [/^grandsire|^dada/, 'A grandsire is the sire of the sire, or the sire of the dam.', 'Grandsire matlab dada ya nana.'],
  [/^granddam|^dadi|^nani/, 'A granddam is the dam of the sire, or the dam of the dam.', 'Granddam matlab dadi ya nani.'],
  [/^greatgrand|^par(?:dad|nan)/, 'A great-grandsire or great-granddam is a parent of a grandsire or granddam: three generations back.', 'Pardada baap ke dada ko kehte hain, aur parnana maa ke nana ko. Dono teen pidhi pehle ke hain.'],
  [/^grand|^pot|^na[twv]|^parpot|^padpot/, 'A grandson or granddaughter is a foal of a son or daughter.', 'Pota poti bete ke bachche hain, nawasa nawasi beti ke bachche.'],
  [/^uncle|^aunt|^chach|^kaka|^ta[uy]|^bua|^bhua|^mama|^mausi|^masi/, 'Uncles and aunts are the brothers and sisters of the sire or the dam.', 'Chacha aur bua baap ke bhai behen hain, mama aur mausi maa ke bhai behen.'],
  [/^sire/, 'The sire is the father of a horse. "Sired by Sultan" means that Sultan is the father.', 'Sire matlab ghode ka baap. "Sired by Sultan" ka matlab hai ki Sultan uska baap hai.'],
  [/^stal?ion/, 'A stallion is a grown male horse that can sire foals.', 'Stallion matlab bada nar ghoda jo bachche de sakta hai.'],
  [/^mare/, 'A mare is a grown female horse.', 'Mare matlab badi ghodi.'],
  [/^gelding/, 'A gelding is a castrated male horse. It cannot sire foals.', 'Gelding matlab khassi kiya hua ghoda. Uske bachche nahi ho sakte.'],
  [/^colt/, 'A colt is a young male horse, under four years here.', 'Colt matlab chaar saal se chhota nar ghoda.'],
  [/^fil/, 'A filly is a young female horse, under four years here.', 'Filly matlab chaar saal se chhoti ghodi.'],
  [/^dam/, 'The dam is the mother of a horse. A horse is "out of" its dam.', 'Dam matlab ghode ki maa.'],
  [/^foal|^progeny|^ofspring|^get|^produce/, 'A foal is a young horse. The foals of a horse are all its sons and daughters.', 'Foal matlab ghode ka bachcha.'],
  [/^sibling|^half|^full|^brother|^sister|^bhai|^beh|^bah/, 'Full siblings have the same sire and the same dam. Half siblings share only one of the two.', 'Full siblings ke maa aur baap dono ek hote hain. Half siblings mein sirf maa ya sirf baap ek hota hai.'],
  [/^bloodline|^pedigre|^ancest|^line|^vansh|^khandan/, 'The bloodline is the record of a horse\'s parents, their parents, and so on.', 'Bloodline matlab ghode ke maa baap, unke maa baap, aur unse pehle ki pidhiyon ka record.'],
]

/** The view joins a horse to its owner, photo and parents. It is quick only for horses that are already chosen. */
const byIds = async (ids: number[]) => ids.length ? [...await db()<Horse[]>`select * from horse_now where id = any(${[...new Set(ids)]}) and hold is null order by born desc nulls last, id desc`] : []

/** Horses with exactly these names, also when they are spelled another way. */
async function namesakes(names: string[]) {
  const found = new Map<string, Hit[]>(), sql = db()
  if (!names.length) return found
  const ids = await sql<{ asked: string; id: number }[]>`select n.asked, m.id from unnest(${names}::text[]) n(asked) cross join lateral (
      (select id from horses where hold is null and sound = sound_key(n.asked) and sound <> '' order by id limit 50)
      union select id from horses where hold is null and id = substring(n.asked from '^mbr(\\d{1,9})$')::int) m`
  const horses = new Map((await byIds(ids.map(r => r.id))).map(h => [h.id, h])), rows = ids.flatMap(r => { const h = horses.get(r.id); return h ? [{ asked: r.asked, h }] : [] })
  for (const name of names) {
    const all = rows.filter(r => r.asked === name).map(r => r.h), exact = all.filter(r => nameKey(r.name) === nameKey(name))
    if (all.length) found.set(name, (exact.length ? exact : all).map(hitOf))
  }
  return found
}
const usable = (n: Node) => n.status !== 'rejected'
/** An ancestor is as sure as the weakest link on the way to it. */
const sureness = (nodes: Node[], path: string): Status | 'held' => {
  const way = nodes.filter(n => path.startsWith(n.path))
  return way.some(n => n.held) ? 'held' : way.every(n => n.status === 'verified') ? 'verified' : 'pending'
}

async function understood(question: string, about: number) {
  const words = wordsOf(question, about ? publicId(about) : ''), found = await namesakes(possibleNames(words))
  return { words, found, ...readQuestion(words, s => found.has(s), placesNamed), hinglish: isHinglish(question) }
}

/** Relations of horses. "colt" and "filly" are types too, and "bhai" is how one speaks to a friend. */
const relationIn = (words: string[]) => words.some(w => isRelation(w) && !/^(?:colt|filly|fillies)s?$|^bhai$/.test(w))
/** Questions about farms, members, one's own records and the studbook. null: the question is about horses. */
async function beyondHorses(question: string, me: Me | null, who: number, skip: number): Promise<Answer | null> {
  const asked = who ? question.toLowerCase().replace(THEIRS, ` member${who} 's `) : question, words = wordsOf(asked), hi = isHinglish(question)
  if (relationIn(words)) return null
  const given = words.map(w => /^member(\d{1,9})$/.exec(w)).find(Boolean), number = isAdmin(me) ? words.find(w => /^[6-9]\d{9}$/.test(w)) : undefined
  const horses = given ? new Map<string, Hit[]>() : await namesakes(possibleNames(words)), runs = given ? [] : possiblePeople(words, isKnown).filter(r => !plainWord(r, words, placesNamed))
  const farmSaid = (r: string) => new RegExp(` ${r.replace(/[^\p{L}\p{N} ]/gu, '.')} (?:farm|stables?|member|stud (?!service|ke liye|fee|charge))`, 'u').test(` ${words.join(' ')} `)
  // A name that a horse has means the horse, until "farm" or "member" stands beside it.
  if ([...horses.keys()].some(h => !farmSaid(h) && !runs.some(r => r !== h && ` ${r} `.includes(` ${h} `) && farmSaid(r))) && !given) return null
  const found = given ? await personById(+given[1], me) : number ? await personByPhone(number) : await peopleNamed(runs, me), also = given || number ? [] : found.filter(p => p.asked !== found[0].asked), run = given ? given[0] : number ?? found[0]?.asked ?? null
  const more = readMore(words, found.length ? run : null, placesNamed)
  if (!found.length && more?.do === 'person') return null
  if (!found.length) {
    // Somebody is meant whom nobody is called: offer those who are spelled nearly so.
    const far = [...runs].sort((a, b) => b.length - a.length)[0]
    if (far && words.some(w => /^(?:contactno|email|login|farm|stud|member|address|approvals?|blocked)$/.test(w))) {
      const near = await peopleLike(far, me)
      if (near.length) return { hinglish: hi, say: [hi ? `“${far}” naam nahi mila. Kya aap inmein se kisi ke baare mein pooch rahe hain?` : `Nobody is called “${far}”. Do you mean one of these?`], rows: [], people: choose(near, words, far) }
      if (!words.some(w => /^(?:stud|farm|contactno|address)$/.test(w))) return { hinglish: hi, say: [hi ? `“${far}” naam ka ghoda, farm ya member nahi mila.` : `No horse, farm or member is called “${far}”.`], rows: [] }
    }
    if (more?.do === 'mine' && more.what === 'horses' && me) {
      const ids = await ownedBy(me.id), whose = hi ? 'Aapke ghodon' : 'your horses'
      return ids.length ? { ...await search(more.wish, hi, skip, [], { ids, title: whose }), more: `/farm/${me.id}` } : { hinglish: hi, say: [hi ? 'Aapke naam par abhi koi ghoda nahi hai.' : 'No horse is in your name yet.'], rows: [], more: '/add' }
    }
    return more && !runs.some(r => horses.has(r)) && (!far || more.do !== 'farms' && more.do !== 'count') ? other(more.do === 'mine' && more.what === 'horses' ? { do: 'mine', what: 'approvals' } : more as Parameters<typeof other>[0], hi, me, skip) : null
  }
  if (more?.do !== 'person' || !run) return null
  if (also.length) return { hinglish: hi, say: [hi ? 'Main ek baar mein ek hi farm ya member ke baare mein bata sakta hoon. Kiske baare mein?' : 'I can answer about one farm or member at a time. Which one?'], rows: [], people: [...choose(found.filter(p => p.asked === run).slice(0, 4), words, run).map(c => ({ ...c, q: only1(c.q, also[0].asked) })), ...choose(also.slice(0, 4), words, also[0].asked).map(c => ({ ...c, q: only1(c.q, run) }))] }
  if (found.length > 1) return { hinglish: hi, say: [hi ? `“${run}” naam ke kai log hain. Aap kiske baare mein pooch rahe hain?` : `Several people are called “${run}”. Which one do you mean?`], rows: [], people: choose(found.slice(0, MOST), words, run) }
  const w = found[0], list = more.topics.find(t => t === 'horses' || t === 'listed' || t === 'past' || t === 'shows') as 'horses' | 'listed' | 'past' | 'shows' | undefined
  if (list && more.topics.length === 1) {
    const ids = list === 'horses' ? await ownedBy(w.id) : await horsesFor(w.id, list), n = farmLink(w), rest = { who: { id: w.id, name: title(w) } }
    const whose = { horses: [`${n} ke ghodon`, `the horses of ${n}`], listed: [`${n} ke dale hue ghodon`, `the horses listed by ${n}`], past: [`${n} ke pehle ke ghodon`, `the horses ${n} owned earlier`], shows: [`${n} ke show wale ghodon`, `the show horses of ${n}`] }[list][hi ? 0 : 1]
    if (!ids.length) return { hinglish: hi, say: [hi ? `${whose} ka koi record nahi hai.` : `${cap(whose)}: none are recorded.`], rows: [personRow(w)], ...rest }
    return { ...await search(more.wish, hi, skip, [], { ids, title: whose }), ...rest, ...(w.member && { more: `/farm/${w.id}` }) }
  }
  return aboutPerson(w, more.topics, hi, me)
}
const choose = (l: Who[], words: string[], run: string) => l.map(p => ({ row: personRow(p), q: ` ${words.join(' ')} `.replace(` ${run} `, ` member${p.id} `).replaceAll(" 's ", "'s ").trim() }))

/** The same question without the other name. */
const only1 = (q: string, name: string) => ` ${q} `.replace(` ${name} `, ' ').replace(/^ (?:aur|and|or|ya) | (?:aur|and|or|ya) (?=(?:ke|ki|ka|'s) )|(?<=^.*member\d+) (?:aur|and) /, ' ').trim()

type Before = { about?: number; who?: number; question?: string; skip?: number }
/** An answer whose names are links. Pages that are closed, of a blocked member or a horse that waits for admin, stay plain text. */
export async function answer(question: string, me: Me | null, before: Before = {}): Promise<Answer> {
  const a = await written(question, me, before), all = [...a.say, ...a.heads ?? [], ...a.facts?.flatMap(f => f.values) ?? []], to = all.flatMap(partsOf).flatMap(p => p.to ?? [])
  if (!to.length) return a
  const ids = (kind: string) => [...new Set(to.filter(x => x.startsWith(kind)).map(x => +x.slice(kind.length)))]
  const open = new Set((await db()<{ to: string }[]>`select '/horse/' || id as to from horses where id = any(${ids('/horse/')}::int[]) and hold is null union all select '/farm/' || id from people where id = any(${ids('/farm/')}::int[]) and status <> 'blocked'`).map(r => r.to)), closed = new Set(to.filter(x => !open.has(x)))
  if (!closed.size) return a
  const cut = (s: string) => unlink(s, closed)
  return { ...a, say: a.say.map(cut), ...(a.heads && { heads: a.heads.map(cut) }), ...(a.facts && { facts: a.facts.map(f => ({ ...f, values: f.values.map(cut) })) }) }
}
async function written(question: string, me: Me | null, { about = 0, who = 0, question: before = '', skip = 0 }: Before): Promise<Answer> {
  if (/\p{L}/u.test(question) && !/[a-z]/i.test(question)) return { hinglish: true, say: ['Abhi main sirf English akshar padh sakta hoon. Jaise: Sultan ka baap kaun hai?', 'For now I can only read English letters.'], rows: [], examples: true }
  const further = before && AMONG.test(question) ? `${before.slice(0, 300)} ${question.slice(0, 200)}` : question.slice(0, 200), beyond = about && question.toLowerCase().search(THEIRS) >= 0 ? null : await beyondHorses(further, me, who, skip)
  if (beyond) return beyond
  let q = await understood(question.slice(0, 200), about)
  if (before && AMONG.test(question) && !q.parts.some(p => 'name' in p && p.sure)) q = await understood(`${before.slice(0, 300)} ${question.slice(0, 200)}`, about)
  const { words, found, ask, wish, hinglish: hi } = q, names = q.parts.flatMap(p => 'name' in p ? [p] : [])
  const only = (say: string, more: Partial<Answer> = {}): Answer => ({ hinglish: hi, say: [say], rows: [], ...more })
  const refuse = () => only(words.some(isRefused) && names.some(p => p.sure) ? hi ? 'Ye jaankari register mein nahi hai. Main bloodline, rang, umar, height, owner, jagah, show record aur stud service ke baare mein bata sakta hoon.' : 'The register does not hold this. I can answer about the bloodline, colour, age, height, owner, place, show records and stud service.'
    : hi ? 'Main sirf is register ke ghodon, stud farms aur owners ke baare mein jawab deta hoon. Jaise bloodline, rang, umar, owner, show record, ya kisi farm ke ghode.' : 'I only answer questions about the horses, stud farms and owners in this register, such as a bloodline, colour, age, owner, show record, or the horses of a farm.', { examples: true })
  if (ask.do === 'not') return only(hi ? 'Main abhi “ke bina” ya “nahi” wali shart nahi samajhta. Jo chahiye, wo likhiye, jaise: DNA verified stallion.' : 'I cannot leave something out yet. Please write what you want, such as: DNA verified stallions.', { examples: true })
  if (ask.do === 'find') return search(wish, hi, skip, q.lost)
  if (ask.do === 'no') return refuse()
  if (ask.do === 'word') { const w = WORDS.find(x => x[0].test(ask.word)); return w ? only(w[hi ? 2 : 1]) : refuse() }
  if (ask.do === 'which') return only(hi ? 'Kis ghode ke baare mein? Sawaal mein uska naam likhiye.' : 'About which horse? Please write its name in the question.', { examples: true })

  const horses: Found[] = []
  for (const n of names.slice(0, 2)) {
    let hits = found.get(n.name) ?? []
    if (n.sure && hits.length === 1) { horses.push(hits[0]); continue }
    if (!n.sure) {
      // A long run of unknown words is not a name.
      if (n.name.split(' ').length > 4) return refuse()
      const near = await similar(n.name.replaceAll(/\bmbr\d+\b/g, ''), undefined, MOST), inside = n.name.split(' ').flatMap(w => found.get(w) ?? [])
      hits = [...new Map([...inside, ...near.map(hitOf)].map(h => [h.id, h])).values()]
      if (!hits.length) return only(hi ? `“${n.name}” naam ka ghoda register mein nahi mila. Naam ya public ID dobara dekhiye.` : `No horse called “${n.name}” is in the register. Please check the name or the public ID.`)
    }
    const again = (h: Hit) => ` ${words.join(' ')} `.replace(` ${n.name} `, ` ${h.code} `).replaceAll(" 's ", "'s ").trim()
    return only(n.sure ? hi ? `“${hits[0].name}” naam ke kai ghode hain. Aap kiske baare mein pooch rahe hain?` : `Several horses are called “${hits[0].name}”. Which one do you mean?`
      : hi ? `“${n.name}” naam ka ghoda nahi mila. Kya aap inmein se kisi ke baare mein pooch rahe hain?` : `No horse is called “${n.name}”. Do you mean one of these?`, { choices: hits.slice(0, MOST).map(h => ({ h, q: again(h) })) })
  }
  const [a, b] = horses
  if (ask.do === 'related') return { ...await relation(a, b, hi), about: a }
  if (ask.do === 'common') return { ...await foalsOfBoth(a, b, hi), about: a }
  if (ask.do === 'facts') {
    const got = await byIds(horses.map(h => h.id)), rows = horses.flatMap(x => got.find(r => r.id === x.id) ?? []), extra: Partial<Answer> = {}
    if (ask.facts[0] === 'summary') return { hinglish: hi, rows: rows.length > 1 ? [] : rows.map(h => horseRow(h, h.owner_farm || h.owner_name || '')), about: a, ...await (rows.length > 1 ? compared(rows, hi) : storyOf(rows[0], hi, me)), ...(rows.length === 1 && { story: true }) }
    const say = await Promise.all(rows.map(h => factsOf(h, ask.facts, hi, me, extra)))
    return { hinglish: hi, say: say.flat(), rows: rows.map(h => horseRow(h, colourName(h.colour, h.colour_name))), about: a, ...extra }
  }
  return { ...await family(a, ask, hi, me, wish, skip), about: a }
}

/** An ancestor by name. One that waits for admin has no page to open. */
const nodeName = (n: Node) => n.held ? plain(called(n)) : horseLink(n)
const nodeRow = (n: Node, small: string, status: Status | 'held'): Row => ({ id: n.id, name: called(n), photo: n.photo, colour: n.colour, small: [small, n.year].filter(Boolean).join(', '), link: !n.held, status })
const horseRow = (h: Horse, small: string, status?: Status): Row => ({ id: h.id, name: called(h), photo: h.photo, colour: h.colour, small: [h.born?.slice(0, 4), small].filter(Boolean).join(', '), link: true, status })

/** One sentence for each detail. */
async function factsOf(h: Horse, facts: Fact[], hi: boolean, me: Me | null, out: Partial<Answer>): Promise<string[]> {
  const n = horseLink(h), she = h.sex === 'female', ki = she ? 'ki' : 'ka', none = (hinglish: string, english: string) => hi ? `${n} ${hinglish} record mein nahi hai.` : `The ${english} of ${n} is not recorded.`
  const deep = (f: Deep) => () => deepFact(h, f, hi, me, out)
  const say: Record<Fact, () => string | Promise<string>> = {
    colour: () => h.colour === 'unknown' ? none('ka rang', 'colour') : hi ? `${n} ka rang ${colourName(h.colour, h.colour_name)} hai.` : `The colour of ${n} is ${colourName(h.colour, h.colour_name)}.`,
    height: () => h.height ? hi ? `${n} ki height ${h.height} inch (${cm(h.height)} cm) hai.` : `${n} is ${h.height} inches (${cm(h.height)} cm) tall.` : none('ki height', 'height'),
    age: () => {
      if (!h.born) return none('ki janm tareekh', 'birth date')
      if (h.late) return hi ? `${n} ka janm ${h.born.slice(0, 4)} mein hua tha.` : `${n} was born in ${h.born.slice(0, 4)}.`
      const now = today(), y = +now.slice(0, 4) - +h.born.slice(0, 4) - (!h.born_year_only && now.slice(5) < h.born.slice(5, 10) ? 1 : 0), born = h.born.slice(0, 4), about = h.born_year_only
      return hi ? `${n} ${about ? 'karib ' : ''}${y ? `${y} saal` : 'ek saal se kam'} ${ki} hai, janm ${born} mein hua.` : `${n} is ${about ? 'about ' : ''}${y ? `${y} year${y === 1 ? '' : 's'}` : 'under a year'} old, born in ${born}.`
    },
    owner: () => { const o = h.owner_id && (h.owner_farm || h.owner_name) ? farmLink({ id: h.owner_id, name: h.owner_name ?? '', farm: h.owner_farm, member: h.owner_member }, true) : ''; return o ? hi ? `${n} ke owner ${o} hain.` : `The owner of ${n} is ${o}.` : none('ka owner', 'owner') },
    breeder: async () => { const b = await breederOfHorse(h.id); return b ? hi ? `${n} ke breeder ${farmLink(b, true)} hain.` : `The breeder of ${n} is ${farmLink(b, true)}.` : none('ka breeder', 'breeder') },
    place: () => h.at_place ? hi ? `${n} ${h.at_place} mein hai.` : `${n} is in ${h.at_place}.` : h.owner_place ? hi ? `${n} ke owner ${h.owner_place} mein hain.` : `The owner of ${n} is in ${h.owner_place}.` : none('ki jagah', 'place'),
    stud: () => !h.at_stud ? hi ? `${n} abhi stud service ke liye available nahi hai.` : `${n} is not listed as available for stud service.` : hi ? `${n} stud service ke liye available hai. ${h.stud_fee ? `Covering charge ${rupees(h.stud_fee)} hai.` : 'Covering charge owner se poochhiye.'}` : `${n} is available for stud service. ${h.stud_fee ? `The covering charge is ${rupees(h.stud_fee)}.` : 'Ask the owner for the covering charge.'}`,
    sale: () => !h.for_sale ? hi ? `${n} abhi bikri ke liye nahi hai.` : `${n} is not for sale now.` : hi ? `${n} bikri ke liye hai. ${h.sale_price ? `Daam ${rupees(h.sale_price)} hai.` : 'Daam owner se poochhiye.'}` : `${n} is for sale. ${h.sale_price ? `The price is ${rupees(h.sale_price)}.` : 'Ask the owner for the price.'}`,
    dna: () => h.dna === 'verified' ? hi ? `${n} DNA verified hai.` : `${n} is DNA verified.` : hi ? `${n} DNA verified nahi hai.` : `${n} is not DNA verified.`,
    late: () => h.late ? hi ? `${n} ab is duniya mein nahi ${she ? 'rahi' : 'raha'}.` : `${n} has died.` : hi ? `Register mein ${n} ke guzar jaane ki koi entry nahi hai.` : `The studbook has no entry that ${n} has died.`,
    owners: deep('owners'), shows: deep('shows'), infoal: deep('infoal'), contact: deep('contact'), coverings: deep('coverings'), chip: deep('chip'), markings: deep('markings'), about: deep('about'), listed: deep('listed'), photo: deep('photo'),
    summary: async () => { const { say: told, ...rest } = await storyOf(h, hi, me); Object.assign(out, rest); return told.join('\n') },
    type: () => { const k = kind(h).toLowerCase(); return hi ? `${n} ek ${k} hai.` : `${n} is a ${k}.` },
  }
  return (await Promise.all(facts.map(f => say[f]()))).flatMap(x => x.split('\n')).filter(Boolean)
}
/** What a list shows beside each horse: whatever was asked for. */
function shown(h: Horse & { foals?: number }, w: Wish, hi: boolean, facts: Fact[] = []) {
  const want = (f: Fact) => facts.includes(f)
  return [
    w.sort === 'foals' && h.foals ? hi ? `${h.foals} ${h.foals === 1 ? 'bachcha' : 'bachche'}` : `${h.foals} foal${h.foals === 1 ? '' : 's'}` : '', colourName(h.colour, h.colour_name),
    (w.height || w.sort === 'tallest' || w.sort === 'shortest' || want('height')) && h.height ? `${h.height} inch` : '', (w.stud || w.fee || !w.sale && (w.sort === 'cheapest' || w.sort === 'dearest') || want('stud')) && h.stud_fee ? rupees(h.stud_fee) : '',
    w.sale || want('sale') ? h.for_sale ? h.sale_price ? hi ? `daam ${rupees(h.sale_price)}` : `price ${rupees(h.sale_price)}` : hi ? 'daam owner se poochhiye' : 'ask the owner for the price' : '' : '',
    want('owner') || w.q ? h.owner_farm || h.owner_name : '', h.at_place || h.owner_place,
  ].filter(Boolean).join(', ')
}
/** Horses that fit, among all or among the relatives of one horse. */
async function search(w: Wish, hi: boolean, skip: number, lost: string[] = [], of?: { ids: number[]; title: string }, facts: Fact[] = []): Promise<Answer> {
  const found = await findHorses(w, of?.ids ?? null, SHOWN, skip), asked = conditions(w, hi), what = [...asked.map(c => c.text), ...found.count && w.sort ? [sortName(w, hi)] : []].join(', '), say: string[] = []
  const whose = of ? hi ? `${of.title} mein se ` : `Among ${of.title}: ` : ''
  say.push(found.count ? hi ? `${whose}${counted(found.count, w, true)} ${found.count === 1 ? 'mila' : 'mile'}${what ? ': ' + what : ''}.` : `${whose}${counted(found.count, w, false)} found${what ? ': ' + what : ''}.` : hi ? `${whose}${of ? '' : 'Aisa '}koi ${counted(1, w, true).slice(2)} nahi mila${what ? ': ' + what : ''}.` : `${whose}no ${counted(0, w, false).slice(2)} found${what ? ': ' + what : ''}.`)
  // A few are named at once, and of a sorted list the first.
  if (found.count && !skip) { const top = found.rows.slice(0, w.sort ? 1 : 3).map(horseLink); if (w.sort && found.count > 1) say.push(hi ? `Sabse upar ${top[0]} hai.` : `${top[0]} comes first.`); else if (found.count <= 3) say.push(hi ? `${together(top, true)}.` : `${together(top, false)}.`) }
  if (lost.length) say.push(hi ? `“${lost.join(' ')}” main nahi samajh paya, isliye use chhod diya.` : `I did not understand “${lost.join(' ')}”, so I left it out.`)
  // Nothing fits: say which one condition is in the way.
  if (!found.count && asked.length > 1) {
    let best = { n: 0, text: '' }
    for (const c of asked) { const { count } = await findHorses(c.without, of?.ids ?? null, 0); if (count > best.n) best = { n: count, text: c.text } }
    if (best.n) say.push(hi ? `“${best.text}” hata dein to ${best.n} ${best.n === 1 ? 'milta hai' : 'milte hain'}.` : `Without “${best.text}” there ${best.n === 1 ? 'is 1' : `are ${best.n}`}.`)
  }
  const tall = w.height || w.sort === 'tallest' || w.sort === 'shortest', old = w.age || w.born || w.sort === 'oldest' || w.sort === 'youngest', sum = w.sort === 'cheapest' || w.sort === 'dearest', price = w.price || w.sale && sum, charge = w.fee || !w.sale && sum
  const missing = [old && (hi ? 'umar' : 'age'), tall && 'height', charge && 'covering charge', price && (hi ? 'daam' : 'price')].filter(Boolean).join(hi ? ' ya ' : ' or ')
  if (missing) say.push(hi ? `Jin ghodon ${(charge || price) && !old && !tall ? 'ka' : 'ki'} ${missing} record mein nahi hai, wo ismein nahi hain.` : `Horses without a recorded ${missing} are not in this list.`)
  return { hinglish: hi, say: say.map(cap), rows: found.rows.map(h => horseRow(h, shown(h, w, hi, facts))), list: true, ...(found.count > skip + SHOWN && { next: skip + SHOWN }) }
}
/** In a walk down from a horse: whether a grandfoal comes through a son or a daughter, also where that one is not known. */
const byChild = () => db()`case when d.depth + length(g.way) < 2 or d.depth > 1 then d.role when substr(g.way, length(g.way) - 1 + d.depth, 1) = 's' then 'sire' else 'dam' end`
/** Every relative that the end of a question asks for. */
async function relativesOf(id: number, end: Exclude<End, { do: 'tree' }>): Promise<number[]> {
  const sql = db(), sex = end.sex ?? null, depth = end.do === 'grandfoals' ? end.great ? 3 : 2 : 1
  if (end.do === 'siblings') return (await siblingsOf(id, sex)).filter(r => !end.only || (end.only === 'full') === (r.shared === 2)).map(r => r.id)
  return (await sql<{ id: number }[]>`with recursive down(id, depth, role) as (select ${id}::int, 0, '' union
      select g.foal_id, d.depth + length(g.way), ${byChild()} from down d join ways g on g.parent_id = d.id and g.status <> 'rejected' join horses c on c.id = g.foal_id and c.hold is null where d.depth + length(g.way) <= ${depth})
    select f.id from horses f where f.id in (select id from down where depth = ${depth} and (${end.do === 'grandfoals' ? end.via ?? null : null}::text is null or role = ${end.do === 'grandfoals' ? end.via ?? null : null})) and (${sex}::text is null or f.sex = ${sex})`).map(r => r.id)
}
/** "Sultan ke bachchon", "the foals of Sultan". */
function groupName(end: Exclude<End, { do: 'tree' }>, called: string, hi: boolean) {
  const s = end.sex, great = end.do === 'grandfoals' && end.great, en = end.do === 'foals' ? s ? s === 'male' ? 'sons' : 'daughters' : 'foals' : end.do === 'siblings' ? `${end.only ? end.only + ' ' : ''}${s ? s === 'male' ? 'brothers' : 'sisters' : 'siblings'}` : `${great ? 'great-' : ''}grand${s ? s === 'male' ? 'sons' : 'daughters' : 'foals'}`
  if (!hi) return `the ${en} of ${called}`
  return `${called} ${s === 'female' ? 'ki' : 'ke'} ${end.do === 'foals' ? s ? s === 'male' ? 'beton' : 'betiyon' : 'bachchon' : end.do === 'siblings' ? `${end.only ? end.only + ' ' : ''}${s ? s === 'male' ? 'bhaiyon' : 'behnon' : 'bhai behnon'}` : great ? 'teesri pidhi ke bachchon' : s ? s === 'male' ? 'poton aur nawason' : 'potiyon aur nawasiyon' : 'pote potiyon'}`
}

async function family(a: Found, ask: Extract<Ask, { do: 'family' }>, hi: boolean, me: Me | null, wish: Wish = NO_WISH, skip = 0): Promise<Answer> {
  const out: Answer = { hinglish: hi, say: [], rows: [] }, { end } = ask, self = horseLink(a)
  const nodes: Node[] = ask.paths[0] || end?.do === 'tree' ? await ancestorsOf(a.id) : [], at = (path: string) => nodes.find(n => n.path === path)
  for (const path of ask.paths) {
    const n = at(path)
    if (path && (!n || !usable(n))) {
      out.say.push(n ? hi ? `${relative(self, path, hi)} ${nodeName(n)} likha gaya tha, par ${path.at(-1) === 's' ? 'stallion' : 'mare'} ke owner ne ise reject kiya.` : `${nodeName(n)} was entered as ${relative(self, path, hi)}, but the ${path.at(-1) === 's' ? 'stallion' : 'mare'} owner rejected this.`
        : hi ? `${relative(self, path, hi)} record mein nahi hai.` : `${cap(relative(self, path, hi))} is not recorded.`)
      continue
    }
    if (n && !end && ask.facts?.length && !n.held) { const [h] = await byIds([n.id]); if (h) { out.say.push(hi ? `${relative(self, path, hi)} ${nodeName(n)} hai.` : `${cap(relative(self, path, hi))} is ${nodeName(n)}.`, ...await factsOf(h, ask.facts, hi, me, out)); out.rows.push(nodeRow(n, relationOnly(path, hi), sureness(nodes, path))); continue } }
    if (n && !end) { out.say.push(hi ? `${relative(self, path, hi)} ${nodeName(n)} hai.` : `${cap(relative(self, path, hi))} is ${nodeName(n)}.`); out.rows.push(nodeRow(n, relationOnly(path, hi), sureness(nodes, path))); continue }
    if (!end) continue
    if (n?.held) { out.say.push(hi ? `${plain(n.name)} ka record abhi admin dekh raha hai.` : `Admin is still checking the record of ${plain(n.name)}.`); continue }
    if (end.do !== 'tree' && (isWish(wish) || ask.facts?.length)) { const h = n ?? a, list = await search(wish, hi, skip, [], { ids: await relativesOf(h.id, end), title: groupName(end, n ? nodeName(n) : self, hi) }, ask.facts); out.say.push(...list.say); out.rows.push(...list.rows); out.list = true; if (ask.paths.length === 1) out.next = list.next; continue }
    await finish(out, n ?? a, n ? `${nodeName(n)} (${relative(self, path, hi)})` : self, end, hi)
  }
  return out
}

/** What the end of a question asks about one horse. */
async function finish(out: Answer, h: Found, called: string, end: End, hi: boolean) {
  if (end.do === 'tree') {
    const nodes = (await ancestorsOf(h.id)).filter(usable), near = nodes.filter(n => n.path.length < 3)
    out.say.push(!near.length ? hi ? `${called} ke maa baap record mein nahi hain.` : `The parents of ${called} are not recorded.` : hi ? `${called} ki bloodline mein ye ghode hain.` : `These horses are in the bloodline of ${called}.`)
    out.rows.push(...near.map(n => nodeRow(n, relationOnly(n.path, hi), sureness(nodes, n.path))))
    out.more = `/horse/${h.id}#bloodline`
  } else if (end.do === 'foals') {
    const rows = await foalsOf(h.id, SHOWN, end.sex), n = rows[0]?.of ?? 0
    const what = end.sex === 'male' ? ['son', 'sons', 'beta', 'bete'] : end.sex === 'female' ? ['daughter', 'daughters', 'beti', 'betiyan'] : ['foal', 'foals', 'bachcha', 'bachche'], one = n === 1 ? 0 : 1
    out.say.push(!n ? hi ? `${called} ${end.sex === 'female' ? 'ki koi beti' : end.sex ? 'ka koi beta' : 'ka koi bachcha'} record mein nahi hai.` : `No ${what[1]} of ${called} are recorded.`
      : hi ? `${called} ${end.sex === 'female' ? 'ki' : one ? 'ke' : 'ka'} ${n} ${what[2 + one]} record mein ${one ? 'hain' : 'hai'}, jinmein se ${rows[0].sure} verified.` : `${called} has ${n} recorded ${what[one]}, ${rows[0].sure} verified.`)
    out.rows.push(...rows.map(f => horseRow(f, parentsLine(f), f.link)))
    if (n > rows.length) out.more = `/horse/${h.id}?foals=all#results`
  } else if (end.do === 'grandfoals') {
    const picked = await db()<{ id: number; of: number }[]>`with recursive down(id, depth, role) as (select ${h.id}::int, 0, '' union
        select g.foal_id, d.depth + length(g.way), ${byChild()} from down d join ways g on g.parent_id = d.id and g.status <> 'rejected' join horses c on c.id = g.foal_id and c.hold is null where d.depth + length(g.way) <= ${end.great ? 3 : 2})
      select f.id, (count(*) over ())::int as of from horses f where f.id in (select id from down where depth = ${end.great ? 3 : 2} and (${end.via ?? null}::text is null or role = ${end.via ?? null})) and (${end.sex ?? null}::text is null or f.sex = ${end.sex ?? null}) order by f.born desc nulls last, f.id desc limit ${SHOWN}`
    const n = picked[0]?.of ?? 0, rows = await byIds(picked.map(x => x.id))
    const en = `${end.great ? 'great-' : ''}grand${end.sex === 'male' ? 'son' : end.sex === 'female' ? 'daughter' : 'foal'}${n === 1 ? '' : 's'}`, through = end.via ? ` through ${end.via === 'sire' ? 'sons' : 'daughters'}` : ''
    const only1 = { male: { sire: 'pota', dam: 'nawasa', any: 'bachche ka beta' }, female: { sire: 'poti', dam: 'nawasi', any: 'bachche ki beti' }, any: { sire: 'bete ka bachcha', dam: 'beti ka bachcha', any: 'bachche ka bachcha' } }[end.sex ?? 'any'][end.via ?? 'any']
    const plural = { male: { sire: 'pote', dam: 'nawase', any: 'pote aur nawase' }, female: { sire: 'potiyan', dam: 'nawasiyan', any: 'potiyan aur nawasiyan' }, any: { sire: 'pota poti', dam: 'nawasa nawasi', any: 'pota poti aur nawasa nawasi' } }[end.sex ?? 'any'][end.via ?? 'any']
    const word = end.great ? end.via === 'sire' && end.sex ? end.sex === 'male' ? n === 1 ? 'parpota' : 'parpote' : n === 1 ? 'parpoti' : 'parpotiyan' : n === 1 ? 'teesri pidhi ka bachcha' : 'teesri pidhi ke bachche' : n === 1 ? only1 : plural, of = end.sex === 'female' ? 'ki' : n === 1 ? 'ka' : 'ke'
    out.say.push(!n ? hi ? `${called} ${of} ${word} record mein nahi hain.` : `No ${en}${through} of ${called} are recorded.` : hi ? `${called} ${of} ${n} ${word} record mein ${n === 1 ? 'hai' : 'hain'}.` : `${called} has ${n} recorded ${en}${through}.`)
    out.rows.push(...rows.map(f => horseRow(f, parentsLine(f))))
  } else {
    const found = await siblingsOf(h.id, end.sex ?? null)
    const full = found.filter(r => r.shared === 2).length, half = found.length - full, picked = found.filter(r => !end.only || (end.only === 'full') === (r.shared === 2))
    const kin = end.sex === 'male' ? ['brother', 'brothers'] : end.sex ? ['sister', 'sisters'] : ['sibling', 'siblings']
    const count = [end.only !== 'half' && full && `${full} full`, end.only !== 'full' && half && `${half} half`].filter(Boolean).join(hi ? ' aur ' : ' and ')
    out.say.push(!picked.length ? hi ? `${called} ke ${end.only ? end.only + ' ' : ''}${end.sex === 'male' ? 'bhai' : end.sex ? 'behen' : 'bhai behen'} record mein nahi hain.` : `No ${end.only ? end.only + ' ' : ''}${kin[1]} of ${called} are recorded.` : hi ? `${called} ${picked.length > 1 ? 'ke' : end.sex === 'female' ? 'ki' : 'ka'} ${count} ${kin[+(picked.length > 1)]} record mein ${picked.length > 1 ? 'hain' : 'hai'}.` : `${called} has ${count} ${kin[+(picked.length > 1)]} on record.`)
    const first = picked.slice(0, SHOWN), horses = await byIds(first.map(r => r.id))
    out.rows.push(...first.flatMap(x => { const r = horses.find(k => k.id === x.id); return r ? [{ r, x }] : [] }).map(({ r, x }) => horseRow(r, `${x.shared === 2 ? 'full' : 'half'} ${kin[0]}, ${[r.sire_name, r.dam_name].filter(Boolean).join(' × ')}`)))
  }
}

async function relation(a: Found, b: Found, hi: boolean): Promise<Answer> {
  const only = (say: string, rows: Row[] = []): Answer => ({ hinglish: hi, say: [say], rows }), A = horseLink(a), B = horseLink(b)
  if (a.id === b.id) return only(hi ? 'Ye dono ek hi ghoda hain.' : 'These are the same horse.')
  const [ups, downs, sexes] = await Promise.all([ancestorsOf(a.id), ancestorsOf(b.id), db()<{ id: number; sex: Sex }[]>`select id, sex from horses where id in ${db()([a.id, b.id])}`]), up = ups.filter(usable), down = downs.filter(usable)
  const sexOf = (h: Found) => sexes.find(x => x.id === h.id)?.sex ?? 'male'
  // Nodes come nearest first.
  for (const [child, parent, nodes] of [[a, b, up], [b, a, down]] as const) {
    const n = nodes.find(x => x.id === parent.id)
    if (n) return only(hi ? `${relative(horseLink(child), n.path, hi)} ${horseLink(parent)} hai. Yaani ${horseLink(child)}, ${horseLink(parent)} ${sexOf(child) === 'female' ? 'ki' : 'ka'} ${descendant(n.path, sexOf(child), hi)} hai.` : `${horseLink(parent)} is ${relative(horseLink(child), n.path, hi)}, so ${horseLink(child)} is a ${descendant(n.path, sexOf(child), hi)} of ${horseLink(parent)}.`, [nodeRow(n, relationOnly(n.path, hi), sureness(nodes, n.path))])
  }
  const one = (l: Node[], p: string) => l.find(n => n.path === p), shared = ['s', 'd'].flatMap(p => { const x = one(up, p); return x && x.id === one(down, p)?.id ? [x] : [] })
  const weakest = (n: Node, m: Node) => { const l = [sureness(up, n.path), sureness(down, m.path)]; return l.includes('held') ? 'held' as const : l.includes('pending') ? 'pending' as const : 'verified' as const }
  if (shared.length) return only(shared.length === 2 ? hi ? `${A} aur ${B} full siblings hain. Dono ke maa aur baap ek hain.` : `${A} and ${B} are full siblings. They have the same sire and dam.`
    : hi ? `${A} aur ${B} half siblings hain. Dono ${shared[0].path === 's' ? 'ka baap' : 'ki maa'} ${nodeName(shared[0])} hai.` : `${A} and ${B} are half siblings. ${nodeName(shared[0])} is the ${shared[0].path === 's' ? 'sire' : 'dam'} of both.`, shared.map(n => nodeRow(n, n.path === 's' ? hi ? 'baap' : 'sire' : hi ? 'maa' : 'dam', weakest(n, one(down, n.path)!))))
  const pairs = up.flatMap(n => down.filter(m => m.id === n.id).map(m => ({ n, m }))).sort((x, y) => x.n.path.length + x.m.path.length - y.n.path.length - y.m.path.length)
  if (pairs.length) {
    const { n, m } = pairs[0], isA = sideways(n.path, m.path, sexOf(a), hi), isB = sideways(m.path, n.path, sexOf(b), hi), ki = (h: Found) => sexOf(h) === 'female' ? 'ki' : 'ka'
    const kin = isA === 'cousin' ? hi ? ` Is naate ${A} aur ${B} cousins hain.` : ` So ${A} and ${B} are cousins.` : isA && (hi || isA === 'uncle' || isA === 'aunt') ? hi ? ` Is naate ${A}, ${B} ${ki(a)} ${isA} hai.` : ` So ${A} is the ${isA} of ${B}.`
      : isB ? hi ? ` Is naate ${B}, ${A} ${ki(b)} ${isB} hai.` : ` So ${B} is the ${isB} of ${A}.` : ''
    return only((hi ? `Haan, dono ki bloodline mein ${nodeName(n)} hai. ${relative(A, n.path, hi)} aur ${relative(B, m.path, hi)} wahi hai.` : `Yes, both have ${nodeName(n)} in the bloodline: ${relative(A, n.path, hi)} and ${relative(B, m.path, hi)}.`) + kin, [nodeRow(n, hi ? 'dono ki bloodline mein' : 'in both bloodlines', weakest(n, m))])
  }
  return only(hi ? `${A} aur ${B} ka koi rishta record mein nahi mila. Record ki 4 pidhi tak dekha gaya.` : `No relation between ${A} and ${B} is on record. Four generations were checked.`)
}

async function foalsOfBoth(a: Found, b: Found, hi: boolean): Promise<Answer> {
  const found = await db()<{ id: number; sure: boolean }[]>`select x.foal_id as id, x.status = 'verified' and y.status = 'verified' as sure from parentage x join parentage y on y.foal_id = x.foal_id and y.parent_id = ${b.id} and y.status <> 'rejected' where x.parent_id = ${a.id} and x.status <> 'rejected'`
  const sure = new Map(found.map(f => [f.id, f.sure])), rows = await byIds(found.map(f => f.id))
  return { hinglish: hi, rows: rows.map(h => horseRow(h, `${a.name} × ${b.name}`, sure.get(h.id) ? 'verified' : 'pending')), say: [!rows.length ? hi ? `${horseLink(a)} aur ${horseLink(b)} ka koi bachcha record mein nahi hai.` : `No foal of ${horseLink(a)} and ${horseLink(b)} is recorded.`
    : hi ? `${horseLink(a)} aur ${horseLink(b)} ${rows.length === 1 ? 'ka 1 bachcha' : `ke ${rows.length} bachche`} record mein ${rows.length === 1 ? 'hai' : 'hain'}.` : `${horseLink(a)} and ${horseLink(b)} have ${rows.length} recorded ${rows.length === 1 ? 'foal' : 'foals'}.`] }
}

/** A foal with its sire, both on public view, for the examples. */
export const exampleHorses = async () => (await db()<{ foal: string; sire: string; state: string }[]>`select f.name as foal, s.name as sire, coalesce((select p.state from people p where p.id = s.owner_id), '') as state from parentage g join horses f on f.id = g.foal_id and f.hold is null join horses s on s.id = g.parent_id and s.hold is null where g.role = 'sire' and g.status <> 'rejected' order by g.foal_id desc limit 1`)[0]
