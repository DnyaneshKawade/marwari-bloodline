import 'server-only'
import { findSamePhotos } from './same-photos'
import { generateRequestDetails, generateVAPIDKeys } from 'web-push'
import { PREGNANCY, today } from '../domain/breeding'
import { isLanguage, translator } from '../domain/language'
import { UNDO_DAYS } from '../domain/join'
import { AGAIN_AFTER, ANSWERS, ASKS, REMIND, compose, type Matter, type Note } from '../domain/notify'
import { HELPS, RIGHTS } from '../domain/rights'
import { forgetOpened } from './limits'
import { db, type Tx } from './db'
import { wordsOf } from './language'
import { newsFor } from './queries/news'
import { siteUrl } from './site'

type Device = { endpoint: string; person_id: number; p256dh: string; auth: string; language: string }
export type Told = { person: number; matter: string; horse: number | null; vals: Record<string, string> }

const g = globalThis as unknown as { pushKey?: { publicKey: string; privateKey: string } }
/** The site's own key pair, made once and kept in the database, so that nobody has to set anything up. */
export async function pushKey() {
  if (g.pushKey) return g.pushKey
  const sql = db(), read = () => sql<{ publicKey: string; privateKey: string }[]>`select public_key as "publicKey", private_key as "privateKey" from push_key`
  let [k] = await read()
  if (!k) {
    const made = generateVAPIDKeys()
    await sql`insert into push_key (public_key, private_key) values (${made.publicKey}, ${made.privateKey}) on conflict do nothing`
    ;[k] = await read()
  }
  return (g.pushKey = k)
}

/** Dates as people here write them. */
export const showDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

/** Sends one message to one browser. A browser that has gone is forgotten; other troubles are only logged, because nobody waits for this. */
async function send(d: Device, note: Note) {
  try {
    const r = generateRequestDetails({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } }, JSON.stringify(note), {
      vapidDetails: { subject: siteUrl.startsWith('https:') ? siteUrl : 'https://example.com', ...await pushKey() }, TTL: 3 * 86400, urgency: 'normal',
    })
    const a = await fetch(r.endpoint, { method: 'POST', headers: r.headers as Record<string, string>, body: new Uint8Array(r.body), signal: AbortSignal.timeout(8000), redirect: 'error' })
    if (a.status === 404 || a.status === 410) await db()`delete from push_devices where endpoint = ${d.endpoint}`
    else if (!a.ok) console.error('push', new URL(d.endpoint).host, a.status, (await a.text()).slice(0, 200))
  } catch (e) { console.error('push', new URL(d.endpoint).host, (e as Error).message) }
}

/** Members with a phone that gets notifications, and who want to hear about open questions. Mostly few, so the long query below is rarely needed. */
const listeners = async () => (await db()<{ id: number }[]>`select distinct p.id from push_devices d join people p on p.id = d.person_id where p.status = 'active' and p.notify_approvals`).map(p => p.id)

/** What waits for each of these members, one row a question. For the phone, and for the notifications on the site. */
const mattersOf = (t: Tx, who: number[]) => t`who as (select p.id, p.phone, p.role = 'admin' as admin,
    case when p.role = 'admin' then ${[...RIGHTS]}::text[] when p.helps = 'helper' then ${[...HELPS.helper.rights]}::text[] when p.helps = 'dna' then ${[...HELPS.dna.rights]}::text[] else '{}' end as rights from people p where p.id in ${t(who)}),
  mine as (select w.id as person, x.* from who w join lateral (
    select g.role || ':' || g.foal_id || ':' || g.parent_id as matter, g.foal_id as horse, g.approver_id, jsonb_build_object('parent', p.name, 'foal', f.name) as vals
      from parentage g join horses f on f.id = g.foal_id join horses p on p.id = g.parent_id where g.status = 'pending' and f.hold is null and (g.approver_id = w.id or w.admin)
    union all select 'infoal:' || g.mare_id || ':' || g.stallion_id || ':' || g.covered_on, g.mare_id, g.approver_id, jsonb_build_object('mare', m.name, 'stallion', s.name)
      from pregnancies g join horses m on m.id = g.mare_id join horses s on s.id = g.stallion_id where g.status = 'pending' and g.covered_on >= current_date - ${PREGNANCY.max}::int and (g.approver_id = w.id or w.admin)
    union all select 'covering:' || g.id, g.mare_id, g.approver_id, jsonb_build_object('mare', m.name, 'stallion', s.name)
      from coverings g join horses m on m.id = g.mare_id join horses s on s.id = g.stallion_id where g.status = 'pending' and (g.approver_id = w.id or w.admin)
  ) x on x.approver_id = w.id or (w.admin and (x.approver_id is null or x.approver_id in (select id from people where status = 'blocked')))),
  matters as (
    select person, matter, horse, vals from mine
    union all select w.id, 'transfer:' || t.horse_id || ':' || extract(epoch from t.created_at), t.horse_id, jsonb_build_object('horse', h.name) from who w join transfers t on t.to_id = w.id join horses h on h.id = t.horse_id
    union all select w.id, 'sale:' || s.horse_id || ':' || extract(epoch from s.created_at), s.horse_id, jsonb_build_object('horse', h.name) from who w join sales s on s.phone = w.phone join horses h on h.id = s.horse_id where not exists (select 1 from claims c where c.horse_id = s.horse_id and c.person_id = w.id)
    union all select w.id, 'request:' || r.id, r.mare_id, jsonb_build_object('mare', m.name, 'stallion', s.name) from who w join horses s on s.owner_id = w.id join covering_requests r on r.stallion_id = s.id and r.status = 'pending' join horses m on m.id = r.mare_id join people p on p.id = r.by_id and p.status = 'active'
    union all select w.id, 'answer:' || r.id || ':' || r.status, r.mare_id, jsonb_build_object('mare', m.name, 'stallion', s.name) from who w join covering_requests r on r.by_id = w.id and r.status <> 'pending' and r.decided_at > now() - interval '3 days' join horses m on m.id = r.mare_id join horses s on s.id = r.stallion_id
    union all select w.id, x.matter, x.horse, jsonb_build_object('horse', x.name, 'name', x.name) from who w join (
      select 'member:' || id as matter, null::int as horse, name from people where status = 'new' and phone is not null
      union all select 'hold:' || id, id, name from horses where hold is not null
      union all select 'claim:' || c.horse_id || ':' || c.person_id, h.id, h.name from claims c join horses h on h.id = c.horse_id
      union all select 'show:' || s.id, h.id, h.name from shows s join horses h on h.id = s.horse_id where s.status = 'pending' and h.hold is null
      union all select 'dna:' || h.id || ':' || (select max(created_at) from files where horse_id = h.id and kind = 'dna'), h.id, h.name from horses h where h.dna = 'sent'
      union all select 'report:' || r.id, h.id, h.name from reports r join horses h on h.id = r.horse_id where r.open
      union all select 'conduct:' || r.id, null, coalesce(nullif(p.farm, ''), p.name) from member_reports r join people p on p.id = r.about_id where r.open
    ) x on (split_part(x.matter, ':', 1) = any(w.rights) or (w.admin and x.matter like 'conduct:%')) and (w.admin or not exists (select 1 from horses h where h.id = x.horse and w.id in (h.owner_id, h.listed_by))))`
/** What waits for one member, for the notifications on the site. */
export const waitingFor = (person: number, most: number) => db().begin(async t => {
  await t`set local jit = off`
  return t<Told[]>`with ${mattersOf(t, [person])} select person, matter, horse, vals from matters where matter is not null and matter not like 'answer:%' order by matter limit ${most}`
})

/** Every open question of the members who want to hear about them, written down as told in the same step, so that two runs at once cannot send it twice. */
const openQuestions = (who: number[]) => db().begin(async t => {
  await t`set local jit = off` // compiling this long query takes far longer than running it
  return t<Told[]>`
  with ${mattersOf(t, who)},
  told as (insert into push_told as p (person_id, matter, told_on) select person, matter, ${today()}::date from matters where matter is not null
    on conflict (person_id, matter) do update set times = p.times + 1, told_on = excluded.told_on where p.times < 2 and p.told_on <= excluded.told_on - ${AGAIN_AFTER}::int returning person_id, matter)
  select m.person, m.matter, m.horse, m.vals from told join matters m on m.person = told.person_id and m.matter = told.matter order by m.matter`
})

const news = async () => { const who = await listeners(); return who.length ? openQuestions(who) : [] }

/** Mares whose foal is expected within a month and again within a week, for their owners. */
const foalsDue = () => db()<Told[]>`
  with due as (select h.owner_id as person, g.mare_id as horse, h.name, (g.covered_on + ${PREGNANCY.usual}::int) as day, (g.covered_on + ${PREGNANCY.usual}::int) - ${today()}::date as left_days
    from pregnancies g join horses h on h.id = g.mare_id join people p on p.id = h.owner_id
    where p.status = 'active' and p.notify_foals and not h.late and exists (select 1 from push_devices d where d.person_id = p.id)),
  matters as (select person, horse, 'due:' || horse || ':' || day || ':' || case when left_days <= ${REMIND.late} then ${REMIND.late}::int else ${REMIND.early}::int end as matter, jsonb_build_object('mare', name, 'date', day) as vals from due where left_days between 0 and ${REMIND.early}),
  told as (insert into push_told (person_id, matter, told_on) select person, matter, ${today()}::date from matters on conflict do nothing returning person_id, matter)
  select m.* from told join matters m on m.person = told.person_id and m.matter = told.matter order by m.matter`

export const asMatter = (r: Told): Matter => {
  const [what, , how] = r.matter.split(':')
  if (what === 'news' || what === 'followers') return { kind: what, ask: '', values: r.vals, horse: null }
  if (what === 'answer') return { kind: 'answer', ask: ANSWERS[how], values: r.vals, horse: r.horse }
  return what === 'due' ? { kind: 'foal', ask: '', values: r.vals, horse: r.horse } : { kind: what === 'transfer' || what === 'sale' ? 'transfer' : 'approval', ask: ASKS[what], values: r.vals, horse: r.horse }
}

const DAY = 864e5
/** Once a day, for those who want it: the newest from the farms they follow, and who began to follow theirs. One message each. */
async function dayNews() {
  const people = await db()<{ id: number; fans: number; fan: string | null }[]>`select p.id, count(f.follower_id)::int as fans, max(coalesce(nullif(w.farm, ''), w.name)) as fan from people p
    left join follows f on f.farm_id = p.id and f.named and f.at > now() - interval '1 day' and not exists (select 1 from blocks b where (b.person_id = p.id and b.blocked_id = f.follower_id) or (b.person_id = f.follower_id and b.blocked_id = p.id)) left join people w on w.id = f.follower_id
    where p.status = 'active' and p.notify_news and exists (select 1 from push_devices d where d.person_id = p.id) group by p.id`
  const out: Told[] = []
  for (const p of people) {
    const news = (await newsFor(p.id, 20)).filter(n => +n.at > Date.now() - DAY), [n] = news
    if (n) out.push({ person: p.id, matter: 'news:', horse: null, vals: { farm: n.farm, kind: n.kind, name: n.name, late: n.late ? '1' : '', parent: n.parent ?? '', show: n.show ?? '', more: String(news.length - 1) } })
    if (p.fans) out.push({ person: p.id, matter: 'followers:', horse: null, vals: { name: p.fan ?? '', n: String(p.fans) } })
  }
  return out
}

/** Sends what was found, each person's in the language of each of their phones. Says who got something. */
async function deliver(found: Told[]) {
  const people = [...new Set(found.map(r => r.person))]
  if (!people.length) return people
  const devices = await db()<Device[]>`select endpoint, person_id, p256dh, auth, language from push_devices where person_id in ${db()(people)}`
  await Promise.all(devices.map(async d => {
    const t = translator(await wordsOf(isLanguage(d.language) ? d.language : 'en'))
    for (const note of compose(found.filter(r => r.person === d.person_id).map(asMatter), t, showDate)) await send(d, note)
  }))
  return people
}

/** Runs after something was saved. The person who saved does not wait for it, and trouble here never reaches them. */
export async function tellWaiting() {
  try { return await deliver(await news()) } catch (e) { console.error('notify', e); return [] }
}

/** Once a day, whoever asks for it: the day is written down first, so a second call finds nothing to do. Never at night. */
export async function daily(hour = +new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }).format(new Date())) {
  if ((hour < 8 || hour > 20) && !process.env.PUSH_TEST_URL) return
  await pushKey()
  const [first] = await db()`update push_key set ran_on = ${today()} where ran_on is distinct from ${today()}::date returning 1`
  if (!first) return
  await db()`update joins set undo = null where undo is not null and at < now() - make_interval(days => ${UNDO_DAYS})`
  await db()`delete from push_told where told_on < ${today()}::date - 400`
  await forgetOpened()
  await deliver([...await news(), ...await foalsDue(), ...await dayNews()])
  await findSamePhotos()
}

/** Shows at once that it works, unless something real was just sent. */
export async function welcome(person: number, endpoint: string) {
  if ((await tellWaiting()).includes(person)) return
  const [d] = await db()<Device[]>`select endpoint, person_id, p256dh, auth, language from push_devices where endpoint = ${endpoint}`
  if (!d) return
  const t = translator(await wordsOf(isLanguage(d.language) ? d.language : 'en'))
  await send(d, { title: t('Notifications are on'), body: t('You will hear when something needs your answer.'), url: '/settings', tag: 'welcome' })
}
