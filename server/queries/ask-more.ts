import 'server-only'
import { WAITING_KINDS, FREE_BYTES, megabytes, percentUsed } from '../../domain/admin'
import type { Help, More, Topic } from '../../domain/ask-more'
import { cap, count, day, farmLink, horseLink, plain, quote, together, type Answer, type Row } from '../../domain/answer'
import { isWish, placeName, type Place } from '../../domain/find'
import { STATUS } from '../../domain/members'
import type { Me, Person } from '../../domain/types'
import { db } from '../db'
import { databaseBytes, siteState, waitingByKind } from './admin'
import { waitingCount } from './approvals'
import { expecting } from './horses'
import { likelyPairs } from './joins'
import { apart } from './blocks'
import { fullMember, notesOn, reportsAbout } from './members'
import { getPerson } from './people'

const SHOWN = 12
export const isAdmin = (me: Me | null) => me?.role === 'admin' && me.status === 'active'
export type Who = { id: number; name: string; farm: string; place: string; photo: string | null; member: boolean; asked: string }

/** People and farms with these names, spelled in any way. A whole name or farm counts before a first name. Blocked members exist for admin only. */
export async function peopleNamed(runs: string[], me: Me | null): Promise<Who[]> {
  if (!runs.length) return []
  const sql = db(), rows = await sql<(Who & { rank: number })[]>`select p.id, p.name, p.farm, p.place, p.phone is not null as member, (select f.id from files f where f.person_id = p.id) as photo, m.asked, m.rank from (
      select n.asked, x.id, min(x.rank) as rank from (select a as asked, sound_key(a) as s from unnest(${runs}::text[]) a) n cross join lateral (
        (select id, 1 as rank from people where sound_key(name) = n.s limit 20) union all (select id, 1 from people where farm_key(farm) = n.s and farm <> '' limit 20)
        union all (select id, 2 from people where sound_key(split_part(name, ' ', 1)) = n.s limit 20)) x where n.s <> '' group by 1, 2) m
    join people p on p.id = m.id where p.role = 'member' ${isAdmin(me) ? sql`` : sql`and p.status <> 'blocked'`} order by p.phone is null, p.id`
  if (!rows.length) return []
  const longest = Math.max(...rows.map(r => r.asked.split(' ').length)), near = rows.filter(r => r.asked.split(' ').length === longest && r.asked === rows.find(x => x.asked.split(' ').length === longest)!.asked), best = Math.min(...near.map(r => r.rank))
  // A second name in the question, apart from the first: "Imran aur Meera ke ghode".
  const first = near[0].asked.split(' '), second = rows.find(r => !r.asked.split(' ').some(w => first.includes(w)) && !near.some(n => n.id === r.id))?.asked, others = rows.filter(r => r.asked === second), top = Math.min(...others.map(r => r.rank))
  return [...near.filter(r => r.rank === best), ...others.filter(r => r.rank === top)]
}
export const personById = async (id: number, me: Me | null): Promise<Who[]> => db()<Who[]>`select p.id, p.name, p.farm, p.place, p.phone is not null as member, (select f.id from files f where f.person_id = p.id) as photo, '' as asked from people p where id = ${id} ${isAdmin(me) ? db()`` : db()`and status <> 'blocked'`}`
export const personByPhone = (phone: string) => db()<Who[]>`select p.id, p.name, p.farm, p.place, p.phone is not null as member, (select f.id from files f where f.person_id = p.id) as photo, '' as asked from people p where phone = ${phone}`
/** For a name that nobody has: who is spelled nearly so. */
export const peopleLike = (name: string, me: Me | null) => db()<Who[]>`select p.id, p.name, p.farm, p.place, p.phone is not null as member, (select f.id from files f where f.person_id = p.id) as photo, '' as asked from people p
  where (p.name % ${name} or p.farm % ${name}) and p.role = 'member' ${isAdmin(me) ? db()`` : db()`and p.status <> 'blocked'`} order by greatest(similarity(p.name, ${name}), similarity(p.farm, ${name})) desc, p.id limit 5`

export const title = (p: { name: string; farm: string }) => p.farm || p.name
export const personRow = (p: Omit<Who, 'asked'>, small = p.place): Row => ({ id: p.id, name: title(p), photo: p.photo, colour: '', small: [p.farm && p.name, small].filter(Boolean).join(', '), link: p.member, person: true })
const inPlaces = (list: Place[]) => { const sql = db(); return list.length ? sql`and (false ${list.reduce((a, p) => sql`${a} or (p.state = ${p.state} ${p.district ? sql`and p.district = ${p.district}` : sql``} ${p.taluka ? sql`and p.taluka = ${p.taluka}` : sql``})`, sql``)})` : sql`` }
export const ownedBy = async (id: number) => (await db()<{ id: number }[]>`select id from horses where owner_id = ${id} and hold is null`).map(r => r.id)

type Counts = { owned: number; stud: number; earlier: number; listed: number; bred: number; won: number; first: string | null }
const countsOf = async (id: number) => (await db()<Counts[]>`select (select count(*)::int from horses where owner_id = ${id} and hold is null) as owned, (select count(*)::int from horses where owner_id = ${id} and hold is null and at_stud) as stud,
  (select count(distinct o.horse_id)::int from ownerships o join horses h on h.id = o.horse_id where o.person_id = ${id} and h.owner_id is distinct from ${id} and h.hold is null) as earlier, (select count(*)::int from horses where listed_by = ${id} and hold is null) as listed, (select count(*)::int from horses where breeder_id = ${id} and hold is null) as bred,
  (select count(*)::int from shows s join horses h on h.id = s.horse_id where h.owner_id = ${id} and h.hold is null and s.status = 'verified') as won, null as first`)[0]

export type Lists = { listed: number[]; past: number[]; shows: number[] }
/** Which horses a topic about a person means. */
export async function horsesFor(id: number, topic: 'listed' | 'past' | 'shows') {
  const sql = db()
  return (await (topic === 'listed' ? sql<{ id: number }[]>`select id from horses where listed_by = ${id} and hold is null` : topic === 'past' ? sql<{ id: number }[]>`select distinct h.id from ownerships o join horses h on h.id = o.horse_id where o.person_id = ${id} and h.owner_id is distinct from ${id} and h.hold is null`
    : sql<{ id: number }[]>`select distinct h.id from shows s join horses h on h.id = s.horse_id where h.owner_id = ${id} and h.hold is null`)).map(r => r.id)
}

/** What is asked about one farm or person. Everything private is behind `inside`. */
export async function aboutPerson(w: Who, topics: Topic[], hi: boolean, me: Me | null): Promise<Answer> {
  const admin = isAdmin(me), inside = admin || me?.id === w.id, n = farmLink(w), out: Answer = { hinglish: hi, say: [], rows: [], who: { id: w.id, name: title(w) } }
  const [pub, full, c] = await Promise.all([getPerson(w.id), inside ? fullMember(w.id) : null, topics.includes('summary') ? countsOf(w.id) : null]), p = pub as Person | null
  const secret = () => hi ? 'Ye jaankari sirf admin dekh sakta hai.' : 'Only admin can see this.', none = hi ? `${n} abhi member nahi hain, isliye ye record mein nahi hai.` : `${n} is not a member yet, so this is not recorded.`
  const member = (f: (m: NonNullable<typeof full>) => string) => !inside ? secret() : full ? f(full) : none
  for (const t of topics) {
    if (t === 'contact') {
      const phone = admin ? full?.phone : me && await apart(me.id, w.id) ? null : p?.contact
      if (phone) { out.say.push(admin ? hi ? `${n} ka number ${phone} hai.` : `The number of ${n} is ${phone}.` : hi ? `${n} se baat karne ke liye neeche ka button dabaiye.` : `Press a button below to reach ${n}.`); out.call = { farm: w.id, name: title(w), ...(admin && { phone }) } }
      else out.say.push(p && !p.member ? none : hi ? `${n} ne apna number nahi dikhaya hai.` : `${n} has not chosen to show a number.`)
    } else if (t === 'place') { const at = p?.state && p.address ? plain(`${p.address}, ${p.place}`) : w.place; out.say.push(at ? hi ? `${n} ${at} mein hai.` : `${n} is in ${at}.` : hi ? `${n} ki jagah record mein nahi hai.` : `The place of ${n} is not recorded.`); if (p?.map_url) out.map = p.map_url }
    else if (t === 'joined') out.say.push(admin && full ? hi ? `${n} ${day(full.created_at)} ko jude.` : `${n} joined on ${day(full.created_at)}.` : p?.member ? hi ? `${n} ${p.joined} se member hain.` : `${n} has been a member since ${p.joined}.` : none)
    else if (t === 'email') out.say.push(member(m => m.email ? hi ? `${n} ka email ${m.email} hai.` : `The email of ${n} is ${m.email}.` : hi ? `${n} ne email nahi diya hai.` : `${n} has given no email.`))
    else if (t === 'login') out.say.push(member(m => m.last_login ? hi ? `${n} ne aakhri baar ${day(m.last_login)} ko login kiya.` : `${n} last logged in on ${day(m.last_login)}.` : hi ? `${n} ka last login record mein nahi hai.` : `The last login of ${n} is not known.`))
    else if (t === 'status') out.say.push(member(m => m.status === 'blocked' ? hi ? `${n} blocked hai.${m.block_reason ? ` Wajah: ${plain(m.block_reason)}.` : ''}` : `${n} is blocked.${m.block_reason ? ` Reason: ${plain(m.block_reason)}.` : ''}` : m.status === 'new' ? hi ? `${n} approval ka wait kar rahe hain.` : `${n} is waiting for approval.` : hi ? `${n} approved member hain.` : `${n} is an approved member.`))
    else if (t === 'approvals') out.say.push(member(m => hi ? `${n} ko ${m.asked} approval ka jawab dena baki hai.` : `${count(m.asked, 'approval')} waiting for ${n}.`))
    else if (t === 'reports' || t === 'notes') {
      if (!admin) out.say.push(secret())
      else if (t === 'notes') { const l = await notesOn(w.id); out.say.push(l.length ? hi ? `${n} ke baare mein ${l.length} private note:` : `${count(l.length, 'private note')} about ${n}:` : hi ? `${n} ke baare mein koi note nahi hai.` : `No notes about ${n}.`, ...l.slice(0, 5).map(x => `${day(x.at)}: ${quote(x.note)}`)); out.more = `/members/${w.id}` }
      else { const l = await reportsAbout(w.id); out.say.push(l.length ? hi ? `${n} ke ghodon par ${l.length} report hain, ${l.filter(x => x.open).length} khuli.` : `${count(l.length, 'report')} about horses of ${n}, ${l.filter(x => x.open).length} open.` : hi ? `${n} ke ghodon par koi report nahi hai.` : `No reports about horses of ${n}.`, ...l.slice(0, 5).map(x => `${horseLink({ id: x.horse_id, name: x.horse })}: ${plain(`${x.reason}, ${x.who}`)}, ${day(x.at)}`)); out.more = `/members/${w.id}` }
    } else if (t === 'summary' && c) {
      const phone = admin ? full?.phone : me && await apart(me.id, w.id) ? null : p?.contact, at = p?.state && p.address ? plain(`${p.address}, ${p.place}`) : plain(w.place)
      const some = c.owned ? (await db()<{ id: number; name: string; late: boolean }[]>`select id, name, late from horses where owner_id = ${w.id} and hold is null order by late, at_stud desc, id desc limit 3`).map(horseLink) : [], rest = c.owned > some.length
      const say = hi ? [
        [w.farm ? `${n} ${at ? at + ' mein ' : ''}hai${p?.founded ? `, ${p.founded} se` : ''}. Ise ${plain(w.name)} chalate hain.` : `${n} ${at ? at + ' se hain' : 'ki jagah record mein nahi hai'}.`],
        [c.owned ? `Inke paas ${c.owned} ${c.owned === 1 ? 'ghoda hai' : 'ghode hain'}: ${together(some, true)}${rest ? ' wagairah' : ''}.` : 'Abhi inke naam par koi ghoda nahi hai.', c.stud && `${c.stud} stud service ke liye available ${c.stud === 1 ? 'hai' : 'hain'}.`, c.bred && `${c.bred} ghode khud breed kiye.`, c.earlier && `${c.earlier} ghode pehle inke paas the.`, c.listed && `Record mein ${c.listed} ghode inhone dale.`, c.won && `Shows mein ${c.won} verified result ${c.won === 1 ? 'hai' : 'hain'}.`],
        [phone ? admin ? `Number ${phone} hai.` : 'Baat karne ke liye neeche ka button dabaiye.' : p?.member && 'Apna number inhone nahi dikhaya hai.', p && !p.member ? 'Abhi website se nahi jude hain.' : p?.joined && `${p.joined} se member hain.`],
        [p?.about && `Apne baare mein likha hai: ${quote(p.about)}`],
        [full && `${admin ? 'Sirf admin ke liye' : 'Sirf aapke liye'}: ${STATUS[full.status]}, ${day(full.created_at)} ko jude, ${full.last_login ? `aakhri login ${day(full.last_login)}` : 'last login pata nahi'}, ${full.email ? `email ${full.email}` : 'email nahi diya'}, ${full.asked ? `${full.asked} approval baki` : 'koi approval baki nahi'}.`],
      ] : [
        [w.farm ? `${n} is${at ? ` in ${at}` : ' a stud farm'}${p?.founded ? `, since ${p.founded}` : ''}. It is run by ${plain(w.name)}.` : `${n} is ${at ? `from ${at}` : 'an owner whose place is not recorded'}.`],
        [c.owned ? `${count(c.owned, 'horse')} here: ${together(some, false)}${rest ? ' among others' : ''}.` : 'No horse is in this name now.', c.stud && `${c.stud} ${c.stud === 1 ? 'is' : 'are'} available for stud service.`, c.bred && `${count(c.bred, 'horse')} bred.`, c.earlier && `${count(c.earlier, 'horse')} owned earlier.`, c.listed && `${count(c.listed, 'horse')} listed in the register.`, c.won && `${count(c.won, 'verified show result')}.`],
        [phone ? admin ? `The number is ${phone}.` : 'Press a button below to reach them.' : p?.member && 'The number is not shown.', p && !p.member ? 'Not a member of the site yet.' : p?.joined && `Member since ${p.joined}.`],
        [p?.about && `In their own words: ${quote(p.about)}`],
        [full && `${admin ? 'For admin only' : 'Only for you'}: ${STATUS[full.status].toLowerCase()}, joined on ${day(full.created_at)}, ${full.last_login ? `last login ${day(full.last_login)}` : 'last login not known'}, ${full.email ? `email ${full.email}` : 'no email'}, ${full.asked ? `${count(full.asked, 'approval')} waiting` : 'no approvals waiting'}.`],
      ]
      out.story = topics.length === 1
      out.say.push(...say.map(l => l.filter(Boolean).join(' ')).filter(Boolean))
      if (phone) out.call = { farm: w.id, name: title(w), ...(admin && { phone }) }
      if (p?.map_url) out.map = p.map_url
      out.rows = [personRow(w)]
    }
  }
  if (!out.rows.length) out.rows = [personRow(w)]
  if (admin && full) out.more ??= `/members/${w.id}`
  return out
}

/** How to do the usual things, and the page to do them on. */
const HOW: Record<Help, [string, string, string]> = {
  register: ['“Join” dabaiye, phir Google se apni pehchaan pakki kijiye. Naam, jagah aur mobile number dene par khata khul jaata hai.', 'Press Join and confirm who you are with Google. Give your name, place and mobile number, and your account opens.', '/register'],
  add: ['Log in karke neeche “Add” dabaiye. Naam, type aur rang zaroori hai, baaki baad mein bhi jod sakte hain.', 'Log in and press Add. Name, type and colour are needed; the rest can come later.', '/add'],
  sell: ['Ghode ke page par “Edit” kholiye aur “Change owner” dabaiye. Naye owner ka naam, mobile number aur bikri ki tareekh likhiye.', 'Press Edit on the page of the horse, then Change owner. Enter the name and mobile number of the new owner and the date of the sale.', '/settings'],
  verify: ['Sire ya dam ke owner ko “Approvals” mein sawal jata hai. Wo haan kahe to “Verified” likha aata hai.', 'The owner of the sire or dam gets a question under Approvals. When they say yes, it shows as verified.', '/approvals'],
  photo: ['Apne ghode ka page kholiye, “Photos” dabaiye aur photo chuniye. Ek ghode ki 5 photos tak daal sakte hain.', 'Open the page of your horse, press Photos and choose one. A horse can have up to 5 photos.', '/settings'],
  claim: ['Ghode ke page par “This is my horse” dabaiye. Admin aapse baat karke ghoda aapke naam karega.', 'Press “This is my horse” on its page. Admin checks it and puts the horse in your name.', '/'],
  password: ['Google se login kijiye, password ki zaroorat nahi. Purana password Settings mein badalta hai. Bhool gaye hain to admin se naya maangiye.', 'Log in with Google, and you need no password. An older password can be changed under Settings. If you forgot it, ask admin to set a new one.', '/settings'],
  stud: ['Apne stallion ke page par “Edit” kholiye aur “Available for stud service?” mein Yes chuniye. Covering charge likhna zaroori nahi hai.', 'Press Edit on the page of your stallion and choose Yes under “Available for stud service?”. The covering charge is optional.', '/settings'],
  covering: ['Ghode ke page par “Edit” aur phir “Covering register” kholiye aur covering ki tareekh likhiye. Doosre ghode ka owner use confirm karega.', 'Press Edit on the page of the horse, open Covering register and enter the date. The owner of the other horse confirms it.', '/settings'],
  edit: ['Apne ghode ke page par “Edit” dabaiye. Apni jaankari “Settings” mein badalti hai.', 'Press Edit on the page of your horse. Your own details are under Settings.', '/settings'],
  report: ['Ghode ke page ke neeche “Report a mistake” dabaiye. Ye sirf admin dekhta hai.', 'Press “Report a mistake” at the bottom of the page of the horse. Only admin sees it.', '/'],
  dna: ['Apne ghode ke page par “Edit” kholkar “DNA report” mein report ki photo ya screenshot daaliye. Admin dekhkar verify karega, aur report sabko dikhegi.', 'Attach a photo or screenshot of the report under DNA report on the Edit page of your horse. Admin checks it, and everyone can open the report.', '/settings'],
  notify: ['Settings mein “Notifications” kholiye aur use chalu kijiye.', 'Open Settings and turn on notifications.', '/settings#notifications'],
  language: ['Settings mein “Language” se bhasha badal sakte hain.', 'Choose your language under Settings.', '/settings'],
  site: ['Marwari Studbook Marwari ghodon ka record hai: bloodline, owner, show record aur stud service. Koi bhi apna ghoda dal sakta hai, aur owner rishton ko verify karte hain.', 'Marwari Studbook is a register of Marwari horses: bloodlines, owners, show records and stud service. Anybody can add a horse, and owners verify the parents.', '/'],
  contact: ['Ghode ya farm ke page par Call aur WhatsApp ke button hain, agar owner ne number dikhaya hai.', 'The page of a horse or farm has buttons for Call and WhatsApp when the owner shows a number.', '/farms'],
}
/** Everything that names no horse and no person. null: this is for the older part of the assistant. */
export async function other(m: Exclude<More, { do: 'person' } | { what: 'horses' }>, hi: boolean, me: Me | null, skip: number): Promise<Answer> {
  const sql = db(), admin = isAdmin(me), only = (say: string, more: Partial<Answer> = {}, then: string[] = []): Answer => ({ hinglish: hi, say: [say, ...then], rows: [], ...more })
  const secret = () => only(hi ? 'Ye jaankari sirf admin dekh sakta hai.' : 'Only admin can see this.'), login = () => only(hi ? 'Pehle log in kijiye, phir main aapke ghodon aur approvals ke baare mein bata sakta hoon.' : 'Please log in first. Then I can tell you about your horses and approvals.', { more: '/login' })
  const where = 'place' in m && m.place.length ? m.place.map(placeName).join(hi ? ' ya ' : ' or ') : ''
  if (m.do === 'farms') {
    const rows = await sql<(Omit<Who, 'asked'> & { n: number; of: number })[]>`select p.id, p.name, p.farm, p.place, p.phone is not null as member, (select f.id from files f where f.person_id = p.id) as photo, count(h.id)::int as n, (count(*) over ())::int as of
      from people p left join horses h on h.owner_id = p.id and h.hold is null where p.phone is not null and p.status = 'active' and p.role = 'member' ${inPlaces(m.place)} group by p.id order by n desc, p.id limit ${SHOWN} offset ${skip}`
    const of = rows[0]?.of ?? 0
    return only(of ? hi ? `${where ? where + ' mein ' : ''}${of === 1 ? '1 stud farm ya owner hai' : `${of} stud farm aur owner hain`}, sabse zyada ghodon wale pehle.` : `${count(of, 'stud farm or owner', 'stud farms and owners')}${where ? ' in ' + where : ''}, those with the most horses first.` : hi ? `${where ? where + ' mein ' : ''}abhi koi stud farm nahi juda hai.` : `No stud farm has joined${where ? ' in ' + where : ''} yet.`,
      { rows: rows.map(r => personRow(r, [r.place, hi ? `${r.n} ${r.n === 1 ? 'ghoda' : 'ghode'}` : count(r.n, 'horse')].filter(Boolean).join(', '))), ...(of > skip + SHOWN && { next: skip + SHOWN }), more: '/farms' })
  }
  if (m.do === 'members') {
    if (!admin) return secret()
    const by = m.silent ? sql`last_login` : sql`created_at`
    const rows = await sql<(Omit<Who, 'asked'> & { status: string; at: Date | null; of: number })[]>`select p.id, p.name, p.farm, p.place, p.status, ${by} as at, (select f.id from files f where f.person_id = p.id) as photo, (count(*) over ())::int as of from people p
      where phone is not null ${m.status ? sql`and status = ${m.status}` : sql``} ${m.silent ? sql`and role = 'member' and (last_login is null or last_login < now() - make_interval(days => ${m.days ?? 30}::int))` : m.days ? sql`and created_at > now() - make_interval(days => ${m.days}::int)` : sql``} ${inPlaces(m.place)} order by ${m.silent ? sql`last_login nulls first,` : sql``} id desc limit ${SHOWN} offset ${skip}`
    const of = rows[0]?.of ?? 0, d = m.silent ? m.days ?? 30 : m.days
    const kind = [m.status && { new: hi ? 'approval ka wait kar rahe' : 'waiting for approval', active: 'approved', blocked: 'blocked' }[m.status], m.silent ? hi ? `${d} din se login nahi` : `no login for ${d} days` : d && (hi ? `pichhle ${d === 1 ? '24 ghante' : d + ' din'} mein jude` : `joined in the last ${d === 1 ? '24 hours' : d + ' days'}`), where].filter(Boolean).join(', ')
    return only(of ? `${count(of, 'member')}${kind ? ': ' + kind : ''}.` : hi ? `Aisa koi member nahi hai${kind ? ': ' + kind : ''}.` : `No such member${kind ? ': ' + kind : ''}.`,
      { rows: rows.map(r => ({ ...personRow(r, [r.place, STATUS[r.status], r.at && day(r.at)].filter(Boolean).join(', ')), href: `/members/${r.id}` })), ...(of > skip + SHOWN && { next: skip + SHOWN }), more: '/members' })
  }
  if (m.do === 'mine') {
    if (!me) return login()
    if (m.what === 'summary') return aboutPerson({ ...(await personById(me.id, me))[0] }, ['summary'], hi, me)
  }
  if (m.do === 'waiting' || m.do === 'mine') {
    if (!me) return login()
    if (!admin) { const n = me.status === 'active' ? await waitingCount(me) : 0; return only(n ? hi ? `Aapke liye ${n} approval baki ${n === 1 ? 'hai' : 'hain'}.` : `${count(n, 'approval')} waiting for you.` : hi ? 'Aapke liye kuch baki nahi hai.' : 'Nothing is waiting for you.', n ? { more: '/approvals' } : {}) }
    const l = await waitingByKind(me), n = l.reduce((a, x) => a + x.n, 0)
    const kinds = Object.keys(WAITING_KINDS).flatMap(k => l.filter(x => x.kind === k)), dates = kinds.flatMap(x => x.oldest ? [+new Date(x.oldest)] : []), oldest = dates.length ? day(new Date(Math.min(...dates))) : ''
    return only(n ? hi ? `Aapke liye ${n} kaam baki ${n === 1 ? 'hai' : 'hain'}: ${together(kinds.map(x => `${WAITING_KINDS[x.kind]} (${x.n})`), true)}.${oldest ? ` Sabse purana ${oldest} se ruka hai.` : ''}` : `${n} waiting for you: ${together(kinds.map(x => `${WAITING_KINDS[x.kind]} (${x.n})`), false)}.${oldest ? ` The oldest has waited since ${oldest}.` : ''}` : hi ? 'Kuch baki nahi hai.' : 'Nothing is waiting for you.', n ? { more: '/approvals' } : {})
  }
  if (m.do === 'storage' || m.do === 'backup') {
    if (!admin) return secret()
    if (m.do === 'storage') { const b = await databaseBytes(), s = await siteState(); return only(hi ? `Free storage ka ${percentUsed(b)}% bhara hai: ${megabytes(FREE_BYTES)} MB mein se ${megabytes(b)} MB. ${s.photos} photos hain.` : `${percentUsed(b)}% of the free storage is used: ${megabytes(b)} of ${megabytes(FREE_BYTES)} MB. There are ${count(s.photos, 'photo')}.`, { more: '/admin' }) }
    const { backup } = await siteState()
    return only(backup ? hi ? `Last backup ${day(backup)} ko hua.` : `The last backup was on ${day(backup)}.` : hi ? 'Backup ki date abhi note nahi hui hai.' : 'No backup has been noted yet.', { more: '/admin' })
  }
  if (m.do === 'duplicates') { if (!admin) return secret(); const l = await likelyPairs(); return only(l.length ? hi ? `${l.length} jodiyan ek jaisi lag rahi hain.` : `${count(l.length, 'likely pair')} to check.` : hi ? 'Koi duplicate nahi mila.' : 'No likely duplicates.', { more: '/duplicates' }) }
  if (m.do === 'reports') {
    if (!admin) return secret()
    const l = await sql<{ horse_id: number; horse: string; reason: string; by: number; who: string; at: Date }[]>`select r.horse_id, h.name as horse, r.reason, p.id as by, p.name as who, r.created_at as at from reports r join horses h on h.id = r.horse_id join people p on p.id = r.person_id where r.open order by r.id desc limit 50`
    return only(l.length ? hi ? `${l.length} report khuli hain.` : `${count(l.length, 'open report')}.` : hi ? 'Koi report khuli nahi hai.' : 'There are no open reports.', l.length ? { more: '/approvals#report' } : {}, l.slice(0, SHOWN).map(r => `${horseLink({ id: r.horse_id, name: r.horse })}: ${plain(r.reason)}. ${hi ? `${farmLink({ id: r.by, name: r.who, member: true })} ne ${day(r.at)} ko bataya.` : `Reported by ${farmLink({ id: r.by, name: r.who, member: true })} on ${day(r.at)}.`}`))
  }
  if (m.do === 'help') { const [hinglish, english, path] = HOW[m.about]; return only(hi ? hinglish : english, { more: path }) }
  if (m.do === 'activity') {
    if (!admin) return secret()
    const [r] = await sql<{ members: number; horses: number; photos: number; logins: number }[]>`select (select count(*)::int from people where phone is not null and created_at > now() - make_interval(days => ${m.days}::int)) as members, (select count(*)::int from horses where created_at > now() - make_interval(days => ${m.days}::int)) as horses, (select count(*)::int from files where kind = 'photo' and created_at > now() - make_interval(days => ${m.days}::int)) as photos, (select count(*)::int from people where last_login > now() - make_interval(days => ${m.days}::int)) as logins`
    const since = m.days === 1 ? hi ? '24 ghante' : '24 hours' : `${m.days} ${hi ? 'din' : 'days'}`
    return only(hi ? `Pichhle ${since} mein ${r.members} naye member jude, ${r.horses} ghode aur ${r.photos} photos dali gayi, aur ${r.logins} logon ne login kiya.` : `In the last ${since}, ${count(r.members, 'new member')} joined, ${count(r.horses, 'horse')} and ${count(r.photos, 'photo')} were added, and ${count(r.logins, 'person', 'people')} logged in.`, { more: '/log?who=all' })
  }
  if (m.do === 'count') {
    const [r] = await sql<{ horses: number; farms: number; stud: number; dna: number; photos: number; shows: number; states: number }[]>`select count(*)::int as horses, (count(*) filter (where at_stud))::int as stud, (count(*) filter (where dna = 'verified'))::int as dna, (select count(*)::int from people where phone is not null and role = 'member' and status = 'active') as farms,
      (select count(*)::int from files where kind = 'photo') as photos, (select count(*)::int from shows s join horses x on x.id = s.horse_id where x.hold is null) as shows, (select count(distinct state)::int from people where state <> '' and status = 'active') as states from horses where hold is null`
    const x = (n: number) => n.toLocaleString('en-IN')
    return only(hi ? `Register mein ${x(r.horses)} ghode aur ${x(r.farms)} member hain${r.states ? `, ${x(r.states)} ${r.states === 1 ? 'state' : 'states'} se` : ''}.` : `The studbook has ${count(r.horses, 'horse')} and ${count(r.farms, 'member')}${r.states ? ` from ${count(r.states, 'state')}` : ''}.`, {}, [hi ? `${x(r.stud)} ghode stud service ke liye available hain aur ${x(r.dna)} DNA verified hain. Saath mein ${x(r.photos)} photos aur ${x(r.shows)} show record hain.` : `${x(r.stud)} are available for stud service and ${x(r.dna)} DNA verified. There are also ${count(r.photos, 'photo')} and ${count(r.shows, 'show record')}.`])
  }
  const list = m.do === 'shows' ? await sql<{ id: number; small: string; of: number }[]>`select s.horse_id as id, concat_ws(', ', s.result, s.class, s.show, s.year) || case when s.status = 'verified' then '' else ${hi ? ' (verified nahi)' : ' (not verified)'} end as small, (count(*) over ())::int as of from shows s join horses h on h.id = s.horse_id where h.hold is null ${m.year ? sql`and s.year = ${m.year}` : sql``} order by s.year desc, s.status = 'verified' desc, s.id desc limit ${SHOWN} offset ${skip}`
    : m.do === 'infoal' ? await sql<{ id: number; small: string; of: number }[]>`select g.mare_id as id, ${hi ? 'gabhin: ' : 'in foal to '} || s.name || ${hi ? ', bachcha karib ' : ', due about '} || to_char(g.covered_on + 345, 'FMDD Mon YYYY') as small, (count(*) over ())::int as of from pregnancies g join horses h on h.id = g.mare_id and h.hold is null join horses s on s.id = g.stallion_id and s.hold is null where g.status <> 'rejected' and ${expecting(sql)} order by g.covered_on limit ${SHOWN} offset ${skip}`
    : await sql<{ id: number; small: string; of: number }[]>`select id, to_char(created_at at time zone 'Asia/Kolkata', 'FMDD Mon YYYY') as small, (count(*) over ())::int as of from horses where hold is null ${m.days ? sql`and created_at > now() - make_interval(days => ${m.days}::int)` : sql``} order by created_at desc, id desc limit ${SHOWN} offset ${skip}`
  const of = list[0]?.of ?? 0, horses = of ? await sql<{ id: number; name: string; late: boolean; colour: string; photo: string | null }[]>`select id, name, late, colour, photo from horse_now where id = any(${list.map(r => r.id)})` : []
  const say = m.do === 'shows' ? of ? hi ? `${m.year ? m.year + ' ke ' : ''}${of === 1 ? '1 show record hai' : `${of} show record hain, naye pehle`}.` : `${count(of, 'show record')}${m.year ? ' of ' + m.year : ''}, newest first.` : hi ? `${m.year ? m.year + ' ka ' : ''}koi show record nahi hai.` : `There are no show records${m.year ? ' of ' + m.year : ''}.`
    : m.do === 'infoal' ? of ? hi ? `${of === 1 ? '1 ghodi gabhin hai' : `${of} ghodiyan gabhin hain, jinka bachcha pehle aana hai wo upar`}.` : `${count(of, 'mare')} in foal, the earliest first.` : hi ? 'Abhi record mein koi ghodi gabhin nahi hai.' : 'No mare is recorded in foal now.'
    : of ? hi ? `${m.days ? `Pichhle ${m.days === 1 ? '24 ghante' : m.days + ' din'} mein ` : 'Register mein '}${of} ghode ${m.days ? 'dale gaye' : 'hain, naye pehle'}.` : `${count(of, 'horse')}${m.days ? ` added in the last ${m.days === 1 ? '24 hours' : m.days + ' days'}` : ', newest entries first'}.` : hi ? 'Is samay mein koi ghoda nahi dala gaya.' : 'No horse was added in this time.'
  return only(cap(say), { rows: list.flatMap(r => { const h = horses.find(x => x.id === r.id); return h ? [{ id: h.id, name: (h.late ? 'Late ' : '') + h.name, photo: h.photo, colour: h.colour, small: r.small, link: true }] : [] }), ...(of > skip + SHOWN && { next: skip + SHOWN }) })
}
export { isWish }
