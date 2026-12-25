import 'server-only'
import { cache } from 'react'
import { called } from '../../domain/breeding'
import type { T } from '../../domain/language'
import { levelOf, pointsOf } from '../../domain/levels'
import { NEWS_SAYS } from '../../domain/news'
import { ANSWERS, ASKS, REMIND } from '../../domain/notify'
import type { Me } from '../../domain/types'
import { db } from '../db'
import { showDate, waitingFor } from '../notify'
import { onlyPasswords } from '../ways'
import { attention } from './attention'
import { goodNews } from './beginning'
import { levelSeen, workOf } from './levels'
import { maresDue, newsFor } from './news'

export type NoteIcon = 'approve' | 'award' | 'calendar' | 'chat' | 'farm' | 'lock' | 'user'
/** at: when it happened. Without it the matter is open now, and its key says whether the member has seen it. */
export type Note = { key: string; at: Date | null; icon: NoteIcon; to: string; title: string; more?: string; fresh: boolean }
export type Notes = { waiting: Note[]; rest: Note[] }

/** How far back, how many open questions, and how many entries at most. */
const DAYS = 30, WAITING = 20, MOST = 40
const WEEK = 7 * 864e5

/** Everything a member should hear about, read from the records themselves. What waits for an answer comes first, then the rest by time. */
export const notesFor = cache(async (me: Me, t: T): Promise<Notes> => {
  const sql = db(), since = sql`now() - make_interval(days => ${DAYS})`, apart = (id: ReturnType<typeof sql>) => sql`exists (select 1 from blocks b where (b.person_id = ${me.id} and b.blocked_id = ${id}) or (b.person_id = ${id} and b.blocked_id = ${me.id}))`
  const [open, [seen], fans, answers, decided, news, due, good, looked, work, told] = await Promise.all([
    waitingFor(me.id, WAITING), sql<{ at: Date; known: string[] }[]>`select notes_seen_at as at, notes_known as known from people where id = ${me.id}`,
    sql<{ id: number; name: string; at: Date }[]>`select p.id, coalesce(nullif(p.farm, ''), p.name) as name, f.at from follows f join people p on p.id = f.follower_id where f.farm_id = ${me.id} and f.at > ${since} and f.named and p.status <> 'blocked' and not ${apart(sql`p.id`)} order by f.at desc limit ${MOST}`,
    sql<{ id: number; status: string; at: Date; mare: string; stallion: string }[]>`select r.id, r.status, r.decided_at as at, m.name as mare, s.name as stallion from covering_requests r join horses m on m.id = r.mare_id join horses s on s.id = r.stallion_id where r.by_id = ${me.id} and r.status <> 'pending' and r.decided_at > ${since} order by r.decided_at desc limit ${MOST}`,
    sql<{ foal_id: number; role: string; foal: string; parent: string; at: Date }[]>`select g.foal_id, g.role, f.name as foal, p.name as parent, g.decided_at as at from horses f join parentage g on g.foal_id = f.id and g.status = 'verified' and g.decided_at > ${since} join horses p on p.id = g.parent_id
      where ${me.id} in (f.owner_id, f.listed_by) and f.hold is null and p.owner_id is distinct from ${me.id} and g.approver_id is distinct from ${me.id} and g.decided_at > f.created_at + interval '1 minute' order by g.decided_at desc limit ${MOST}`,
    newsFor(me.id, MOST), maresDue(me.id), goodNews(me.id), attention(me.id), me.role === 'admin' ? null : workOf(me.id), levelSeen(me.id)])
  const known = new Set(seen.known), now = Date.now(), level = work && levelOf(pointsOf(work))
  const note = (n: Omit<Note, 'fresh'>): Note => ({ ...n, fresh: n.at ? +n.at > +seen.at : !known.has(n.key) })
  const waiting = open.map(q => { const [what] = q.matter.split(':'); return note({ key: q.matter, at: null, icon: what === 'request' ? 'chat' : 'approve', to: '/approvals', title: t(ASKS[what], q.vals) }) })
  // One line for each farm, with its newest.
  const farms = Map.groupBy(news.filter(n => now - +n.at < WEEK), n => n.farm_id)
  const rest = [
    ...!onlyPasswords && !me.sure ? [note({ key: 'login', at: null, icon: 'lock', to: '/settings#login', title: t('Add a second way to log in'), more: t('Then you need no password.') })] : [],
    ...level && level.at > told ? [note({ key: 'level:' + level.at, at: null, icon: 'award', to: '/level', title: t('You reached a new level: {level}', { level: t(level.name) }), more: t('See your badges and the next level.') })] : [],
    ...looked ? [note({ key: 'looked:' + Math.floor(now / WEEK), at: null, icon: 'user', to: `/horse/${looked.id}`, title: looked.n === 1 ? t('One member looked at your horses in 7 days') : t('{n} members looked at your horses in 7 days', { n: looked.n }), more: t('Most looked at: {name}', { name: called(looked, t) }) })] : [],
    ...due.map(m => { const left = (+new Date(m.due) - now) / 864e5; return note({ key: 'due:' + m.id, at: new Date(+new Date(m.due) - (left <= REMIND.late ? REMIND.late : REMIND.early) * 864e5), icon: 'calendar', to: `/horse/${m.id}`, title: t('Foal expected soon: {mare}', { mare: m.name }), more: t('Expected date: {date}', { date: showDate(m.due) }) }) }),
    ...good.map(g => note({ key: 'good:' + g.id, at: g.at, icon: 'award', to: `/horse/${g.id}#share`, title: t('Good news about {name}', { name: called(g, t) }), more: t('Share it with a picture.') })),
    ...decided.map(d => note({ key: `yes:${d.foal_id}:${d.role}`, at: d.at, icon: 'approve', to: `/horse/${d.foal_id}#bloodline`, title: t(d.role === 'sire' ? '{parent} is confirmed as the sire of {foal}' : '{parent} is confirmed as the dam of {foal}', { parent: d.parent, foal: d.foal }) })),
    ...answers.map(a => note({ key: `answer:${a.id}`, at: a.at, icon: 'chat', to: '/requests', title: t(ANSWERS[a.status], { stallion: a.stallion }), more: t('Mare: {mare}', { mare: a.mare }) })),
    ...fans.map(f => note({ key: `fan:${f.id}`, at: f.at, icon: 'user', to: `/farm/${f.id}`, title: t('{name} follows your farm', { name: f.name }) })),
    ...[...farms.values()].map(([n, ...others]) => note({ key: `news:${n.farm_id}`, at: n.at, icon: 'farm', to: others.length ? `/farm/${n.farm_id}` : `/horse/${n.id}`, title: `${n.farm}: ${t(NEWS_SAYS[n.kind], { name: called(n, t), parent: n.parent ?? '', show: n.show ?? '' })}`, more: others.length ? t(others.length === 1 ? 'And 1 more' : 'And {n} more', { n: others.length }) : undefined })),
  ].sort((a, b) => +(b.at ?? now) - +(a.at ?? now)).slice(0, MOST)
  return { waiting, rest }
})
export const freshOnes = (n: Notes) => [...n.waiting, ...n.rest].filter(x => x.fresh).length

/** The member has looked. Matters without a time are remembered by their key, until they are over. */
export const noteSeen = (me: number, n: Notes) => db()`update people set notes_seen_at = now(), notes_known = ${[...n.waiting, ...n.rest].filter(x => !x.at).map(x => x.key)} where id = ${me}`
