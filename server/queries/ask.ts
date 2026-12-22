import 'server-only'
import { publicId } from '../../domain/access'
import { inHinglish, partsOf, possibleNames, understand, wordsOf, type Ask, type End } from '../../domain/ask'
import { nameKey } from '../../domain/breeding'
import { ancestorInEnglish, ancestorInHinglish, descendant, sideways, type Sex } from '../../domain/relation'
import type { Hit, Horse, Node, Status } from '../../domain/types'
import { db } from '../db'
import { ancestorsOf, foalsOf } from './horses'
import { hitOf, similar } from './search'

type Row = { id: number; name: string; photo: string | null; colour: string; small: string; link: boolean; status?: Status | 'held' }
export type Answer = {
  hinglish: boolean; say: string[]; rows: Row[]
  /** The horse that "uska" or "its" means in the next question. */
  about?: { id: number; name: string }
  /** Horses to choose from, each with the question asked again for exactly that horse. */
  choices?: { h: Hit; q: string }[]
  more?: string; examples?: boolean
}
type Found = { id: number; name: string }

const MOST = 8, SHOWN = 12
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
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

export async function answer(question: string, about: number): Promise<Answer> {
  if (/\p{L}/u.test(question) && !/[a-z]/i.test(question)) return { hinglish: true, say: ['Abhi main sirf English akshar padh sakta hoon. Jaise: Sultan ka baap kaun hai?', 'For now I can only read English letters.'], rows: [], examples: true }
  const words = wordsOf(question.slice(0, 200), about ? publicId(about) : ''), found = await namesakes(possibleNames(words))
  const parts = partsOf(words, s => found.has(s)), ask = understand(parts), hi = inHinglish(parts), names = parts.flatMap(p => 'name' in p ? [p] : [])
  const only = (say: string, more: Partial<Answer> = {}): Answer => ({ hinglish: hi, say: [say], rows: [], ...more })
  const refuse = () => only(hi ? 'Main sirf ghodon ki bloodline ke sawaalon ka jawab deta hoon, jaise baap, maa, bachche ya rishta.' : 'I only answer questions about bloodlines, such as the sire, the dam, foals or how two horses are related.', { examples: true })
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
  if (ask.do === 'common') return { ...await together(a, b, hi), about: a }
  return { ...await family(a, ask, hi), about: a }
}

const nodeRow = (n: Node, small: string, status: Status | 'held'): Row => ({ id: n.id, name: n.name, photo: n.photo, colour: n.colour, small: [small, n.year].filter(Boolean).join(', '), link: !n.held, status })
const horseRow = (h: Horse, small: string, status?: Status): Row => ({ id: h.id, name: h.name, photo: h.photo, colour: h.colour, small: [h.born?.slice(0, 4), small].filter(Boolean).join(', '), link: true, status })

async function family(a: Found, ask: Extract<Ask, { do: 'family' }>, hi: boolean): Promise<Answer> {
  const out: Answer = { hinglish: hi, say: [], rows: [] }, { end } = ask
  const nodes: Node[] = ask.paths[0] || end?.do === 'tree' ? await ancestorsOf(a.id) : [], at = (path: string) => nodes.find(n => n.path === path)
  for (const path of ask.paths) {
    const n = at(path)
    if (path && (!n || !usable(n))) {
      out.say.push(n ? hi ? `${relative(a.name, path, hi)} ${n.name} likha gaya tha, par ${path.at(-1) === 's' ? 'stallion' : 'mare'} ke owner ne ise reject kiya.` : `${n.name} was entered as ${relative(a.name, path, hi)}, but the ${path.at(-1) === 's' ? 'stallion' : 'mare'} owner rejected this.`
        : hi ? `${relative(a.name, path, hi)} record mein nahi hai.` : `${cap(relative(a.name, path, hi))} is not recorded.`)
      continue
    }
    if (n && !end) { out.say.push(hi ? `${relative(a.name, path, hi)} ${n.name} hai.` : `${cap(relative(a.name, path, hi))} is ${n.name}.`); out.rows.push(nodeRow(n, relationOnly(path, hi), sureness(nodes, path))); continue }
    if (!end) continue
    if (n?.held) { out.say.push(hi ? `${n.name} ka record abhi admin dekh raha hai.` : `Admin is still checking the record of ${n.name}.`); continue }
    await finish(out, n ?? a, n ? `${n.name} (${relative(a.name, path, hi)})` : a.name, end, hi)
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
    out.rows.push(...rows.map(f => horseRow(f, [f.sire_name, f.dam_name].filter(Boolean).join(' × '), f.link)))
    if (n > rows.length) out.more = `/horse/${h.id}?foals=all#results`
  } else if (end.do === 'grandfoals') {
    const picked = await db()<{ id: number; of: number }[]>`with recursive down(id, depth, role) as (select ${h.id}::int, 0, '' union
        select g.foal_id, d.depth + 1, case when d.depth = 1 then g.role else d.role end from down d join parentage g on g.parent_id = d.id and g.status <> 'rejected' join horses c on c.id = g.foal_id and c.hold is null where d.depth < ${end.great ? 3 : 2})
      select f.id, (count(*) over ())::int as of from horses f where f.id in (select id from down where depth = ${end.great ? 3 : 2} and (${end.via ?? null}::text is null or role = ${end.via ?? null})) and (${end.sex ?? null}::text is null or f.sex = ${end.sex ?? null}) order by f.born desc nulls last, f.id desc limit ${SHOWN}`
    const n = picked[0]?.of ?? 0, rows = await byIds(picked.map(x => x.id))
    const en = `${end.great ? 'great-' : ''}grand${end.sex === 'male' ? 'son' : end.sex === 'female' ? 'daughter' : 'foal'}${n === 1 ? '' : 's'}`, through = end.via ? ` through ${end.via === 'sire' ? 'sons' : 'daughters'}` : ''
    const only1 = { male: { sire: 'pota', dam: 'nawasa', any: 'bachche ka beta' }, female: { sire: 'poti', dam: 'nawasi', any: 'bachche ki beti' }, any: { sire: 'bete ka bachcha', dam: 'beti ka bachcha', any: 'bachche ka bachcha' } }[end.sex ?? 'any'][end.via ?? 'any']
    const plural = { male: { sire: 'pote', dam: 'nawase', any: 'pote aur nawase' }, female: { sire: 'potiyan', dam: 'nawasiyan', any: 'potiyan aur nawasiyan' }, any: { sire: 'pota poti', dam: 'nawasa nawasi', any: 'pota poti aur nawasa nawasi' } }[end.sex ?? 'any'][end.via ?? 'any']
    const word = end.great ? end.via === 'sire' && end.sex ? end.sex === 'male' ? n === 1 ? 'parpota' : 'parpote' : n === 1 ? 'parpoti' : 'parpotiyan' : n === 1 ? 'teesri pidhi ka bachcha' : 'teesri pidhi ke bachche' : n === 1 ? only1 : plural, of = end.sex === 'female' ? 'ki' : n === 1 ? 'ka' : 'ke'
    out.say.push(!n ? hi ? `${called} ${of} ${word} record mein nahi hain.` : `No ${en}${through} of ${called} are recorded.` : hi ? `${called} ${of} ${n} ${word} record mein ${n === 1 ? 'hai' : 'hain'}.` : `${called} has ${n} recorded ${en}${through}.`)
    out.rows.push(...rows.map(f => horseRow(f, [f.sire_name, f.dam_name].filter(Boolean).join(' × '))))
  } else {
    const found = await db()<{ id: number; shared: number }[]>`select o.foal_id as id, count(*)::int as shared from parentage m join parentage o on o.role = m.role and o.parent_id = m.parent_id and o.foal_id <> m.foal_id and o.status <> 'rejected'
      join horses f on f.id = o.foal_id and f.hold is null and (${end.sex ?? null}::text is null or f.sex = ${end.sex ?? null}) where m.foal_id = ${h.id} and m.status <> 'rejected' group by 1 order by 2 desc, 1 desc`
    const full = found.filter(r => r.shared === 2).length, half = found.length - full, picked = found.filter(r => !end.only || (end.only === 'full') === (r.shared === 2))
    const kin = end.sex === 'male' ? ['brother', 'brothers'] : end.sex ? ['sister', 'sisters'] : ['sibling', 'siblings']
    const count = [end.only !== 'half' && full && `${full} full`, end.only !== 'full' && half && `${half} half`].filter(Boolean).join(hi ? ' aur ' : ' and ')
    out.say.push(!picked.length ? hi ? `${called} ke ${end.only ? end.only + ' ' : ''}${end.sex === 'male' ? 'bhai' : end.sex ? 'behen' : 'bhai behen'} record mein nahi hain.` : `No ${end.only ? end.only + ' ' : ''}${kin[1]} of ${called} are recorded.` : hi ? `${called} ${picked.length > 1 ? 'ke' : end.sex === 'female' ? 'ki' : 'ka'} ${count} ${kin[+(picked.length > 1)]} record mein ${picked.length > 1 ? 'hain' : 'hai'}.` : `${called} has ${count} ${kin[+(picked.length > 1)]} on record.`)
    const first = picked.slice(0, SHOWN), horses = await byIds(first.map(r => r.id))
    out.rows.push(...first.flatMap(x => { const r = horses.find(k => k.id === x.id); return r ? [{ r, x }] : [] }).map(({ r, x }) => horseRow(r, `${x.shared === 2 ? 'full' : 'half'} ${kin[0]}, ${[r.sire_name, r.dam_name].filter(Boolean).join(' × ')}`)))
  }
}

async function relation(a: Found, b: Found, hi: boolean): Promise<Answer> {
  const only = (say: string, rows: Row[] = []): Answer => ({ hinglish: hi, say: [say], rows })
  if (a.id === b.id) return only(hi ? 'Ye dono ek hi ghoda hain.' : 'These are the same horse.')
  const [ups, downs, sexes] = await Promise.all([ancestorsOf(a.id), ancestorsOf(b.id), db()<{ id: number; sex: Sex }[]>`select id, sex from horses where id in ${db()([a.id, b.id])}`]), up = ups.filter(usable), down = downs.filter(usable)
  const sexOf = (h: Found) => sexes.find(x => x.id === h.id)?.sex ?? 'male'
  // Nodes come nearest first.
  for (const [child, parent, nodes] of [[a, b, up], [b, a, down]] as const) {
    const n = nodes.find(x => x.id === parent.id)
    if (n) return only(hi ? `${relative(child.name, n.path, hi)} ${parent.name} hai. Yaani ${child.name}, ${parent.name} ${sexOf(child) === 'female' ? 'ki' : 'ka'} ${descendant(n.path, sexOf(child), hi)} hai.` : `${parent.name} is ${relative(child.name, n.path, hi)}, so ${child.name} is a ${descendant(n.path, sexOf(child), hi)} of ${parent.name}.`, [nodeRow(n, relationOnly(n.path, hi), sureness(nodes, n.path))])
  }
  const one = (l: Node[], p: string) => l.find(n => n.path === p), shared = ['s', 'd'].flatMap(p => { const x = one(up, p); return x && x.id === one(down, p)?.id ? [x] : [] })
  const weakest = (n: Node, m: Node) => { const l = [sureness(up, n.path), sureness(down, m.path)]; return l.includes('held') ? 'held' as const : l.includes('pending') ? 'pending' as const : 'verified' as const }
  if (shared.length) return only(shared.length === 2 ? hi ? `${a.name} aur ${b.name} full siblings hain. Dono ke maa aur baap ek hain.` : `${a.name} and ${b.name} are full siblings. They have the same sire and dam.`
    : hi ? `${a.name} aur ${b.name} half siblings hain. Dono ${shared[0].path === 's' ? 'ka baap' : 'ki maa'} ${shared[0].name} hai.` : `${a.name} and ${b.name} are half siblings. ${shared[0].name} is the ${shared[0].path === 's' ? 'sire' : 'dam'} of both.`, shared.map(n => nodeRow(n, n.path === 's' ? hi ? 'baap' : 'sire' : hi ? 'maa' : 'dam', weakest(n, one(down, n.path)!))))
  const pairs = up.flatMap(n => down.filter(m => m.id === n.id).map(m => ({ n, m }))).sort((x, y) => x.n.path.length + x.m.path.length - y.n.path.length - y.m.path.length)
  if (pairs.length) {
    const { n, m } = pairs[0], isA = sideways(n.path, m.path, sexOf(a), hi), isB = sideways(m.path, n.path, sexOf(b), hi), ki = (h: Found) => sexOf(h) === 'female' ? 'ki' : 'ka'
    const kin = isA === 'cousin' ? hi ? ` Is naate ${a.name} aur ${b.name} cousins hain.` : ` So ${a.name} and ${b.name} are cousins.` : isA && (hi || isA === 'uncle' || isA === 'aunt') ? hi ? ` Is naate ${a.name}, ${b.name} ${ki(a)} ${isA} hai.` : ` So ${a.name} is the ${isA} of ${b.name}.`
      : isB ? hi ? ` Is naate ${b.name}, ${a.name} ${ki(b)} ${isB} hai.` : ` So ${b.name} is the ${isB} of ${a.name}.` : ''
    return only((hi ? `Haan, dono ki bloodline mein ${n.name} hai. ${relative(a.name, n.path, hi)} aur ${relative(b.name, m.path, hi)} wahi hai.` : `Yes, both have ${n.name} in the bloodline: ${relative(a.name, n.path, hi)} and ${relative(b.name, m.path, hi)}.`) + kin, [nodeRow(n, hi ? 'dono ki bloodline mein' : 'in both bloodlines', weakest(n, m))])
  }
  return only(hi ? `${a.name} aur ${b.name} ka koi rishta record mein nahi mila. Record ki 4 pidhi tak dekha gaya.` : `No relation between ${a.name} and ${b.name} is on record. Four generations were checked.`)
}

async function together(a: Found, b: Found, hi: boolean): Promise<Answer> {
  const found = await db()<{ id: number; sure: boolean }[]>`select x.foal_id as id, x.status = 'verified' and y.status = 'verified' as sure from parentage x join parentage y on y.foal_id = x.foal_id and y.parent_id = ${b.id} and y.status <> 'rejected' where x.parent_id = ${a.id} and x.status <> 'rejected'`
  const sure = new Map(found.map(f => [f.id, f.sure])), rows = await byIds(found.map(f => f.id))
  return { hinglish: hi, rows: rows.map(h => horseRow(h, `${a.name} × ${b.name}`, sure.get(h.id) ? 'verified' : 'pending')), say: [!rows.length ? hi ? `${a.name} aur ${b.name} ka koi bachcha record mein nahi hai.` : `No foal of ${a.name} and ${b.name} is recorded.`
    : hi ? `${a.name} aur ${b.name} ${rows.length === 1 ? 'ka 1 bachcha' : `ke ${rows.length} bachche`} record mein ${rows.length === 1 ? 'hai' : 'hain'}.` : `${a.name} and ${b.name} have ${rows.length} recorded ${rows.length === 1 ? 'foal' : 'foals'}.`] }
}

/** A foal with its sire, both on public view, for the examples. */
export const exampleHorses = async () => (await db()<{ foal: string; sire: string }[]>`select f.name as foal, s.name as sire from parentage g join horses f on f.id = g.foal_id and f.hold is null join horses s on s.id = g.parent_id and s.hold is null where g.role = 'sire' and g.status <> 'rejected' order by g.foal_id desc limit 1`)[0]
