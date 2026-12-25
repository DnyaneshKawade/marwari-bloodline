/** What a notification says and where a phone may be reached. Knows no database. */
import { called } from './breeding.ts'
import { later, type T } from './language.ts'
import { NEWS_SAYS, type NewsKind } from './news.ts'

/** Something a member should hear about. ask is a sentence, and values fill its blanks. */
export type Matter = { kind: 'approval' | 'transfer' | 'foal' | 'answer' | 'news' | 'followers'; ask: string; values: Record<string, string>; horse: number | null }
export type Note = { title: string; body: string; url: string; tag: string }

/** How many days before the expected day the owner of the mare is reminded. */
export const REMIND = { early: 30, late: 7 }
/** An open question is mentioned when it comes, and once more after this many days. */
export const AGAIN_AFTER = 7

/** The questions as the Approvals page asks them, by the first part of the matter. Those for admin only stay in English. */
export const ASKS: Record<string, string> = {
  sire: later('Is {parent} the sire of {foal}?'), dam: later('Is {parent} the dam of {foal}?'),
  infoal: later('Is {mare} in foal to {stallion}?'), covering: later('Was {mare} covered by {stallion}?'),
  transfer: later('Accept {horse} into your stud?'), sale: later('Accept {horse} into your stud?'),
  request: later('Can {mare} be covered by {stallion}?'),
  member: 'New member: {name}', hold: 'Check new entry: {horse}', claim: 'Ownership claim: {horse}', show: 'Show record: {horse}', dna: 'DNA report: {horse}', report: 'Report on {horse}', conduct: 'Report about a member: {name}',
}

/** What the owner of a mare hears once their request for a covering is answered. */
export const ANSWERS: Record<string, string> = { accepted: later('{stallion}: your covering request was accepted'), declined: later('{stallion}: your covering request was declined') }

/** One notification for all open questions, one for each foal that is due, and one for each answer. */
export function compose(matters: Matter[], t: T, showDate: (d: string) => string): Note[] {
  const open = matters.filter(m => m.kind === 'approval' || m.kind === 'transfer'), out: Note[] = []
  if (open.length) out.push({ title: open.length === 1 ? t('An approval is waiting for you') : t('{n} approvals are waiting for you', { n: open.length }), body: t(open[0].ask, open[0].values), url: '/approvals', tag: 'approvals' })
  for (const m of matters) if (m.kind === 'foal') out.push({ title: t('Foal expected soon: {mare}', { mare: m.values.mare }), body: t('Expected date: {date}', { date: showDate(m.values.date) }), url: `/horse/${m.horse}`, tag: `foal-${m.horse}` })
  for (const m of matters) if (m.kind === 'answer') out.push({ title: t(m.ask, m.values), body: t('Mare: {mare}', { mare: m.values.mare }), url: '/requests', tag: `answer-${m.horse}` })
  for (const m of matters) if (m.kind === 'news') {
    const { farm, kind, name, late, parent, show, more } = m.values
    out.push({ title: t('News from {farm}', { farm }), body: t(NEWS_SAYS[kind as NewsKind], { name: called({ name, late: !!late }, t), parent, show }) + (+more ? '. ' + t(more === '1' ? 'And 1 more' : 'And {n} more', { n: more }) : ''), url: '/', tag: 'news' })
  }
  for (const m of matters) if (m.kind === 'followers') out.push({ title: m.values.n === '1' ? t('{name} follows your farm', { name: m.values.name }) : t('{n} new followers', { n: m.values.n }), body: t('See who follows your farm.'), url: '/notifications', tag: 'followers' })
  return out
}

/** The push services of the browser makers. The address comes from the browser, so anything else is refused: our server must not be sent to other places. */
const SERVICES = /^(fcm\.googleapis\.com|([\w-]+\.)*push\.services\.mozilla\.com|([\w-]+\.)*push\.apple\.com|([\w-]+\.)*notify\.windows\.com)$/
export function pushAddress(s: string, alsoAllowed?: string) {
  if (s.length > 1000 || !URL.canParse(s)) return null
  const u = new URL(s)
  if (alsoAllowed && u.origin === alsoAllowed) return u.href
  return u.protocol === 'https:' && !u.port && !u.username && !u.password && SERVICES.test(u.hostname) ? u.href : null
}
/** The two keys a browser makes for its messages, in their fixed lengths. */
export const pushKeys = (p256dh: string, auth: string) => /^[\w-]{87}=?$/.test(p256dh) && /^[\w-]{22}(==)?$/.test(auth)
