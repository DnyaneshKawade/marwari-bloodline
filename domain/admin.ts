/** What the admin page says about the state of the site. Knows no database. */

import { isDummy } from './terms.ts'

/** The free plan of the database ends here, and members could then save nothing more. */
export const FREE_BYTES = 500 * 1024 * 1024
export const WARN_AT = 80
/** The backup runs twice a week, so four days without one is normal. */
const BACKUP_DAYS = 5, DAILY_DAYS = 2

/** The kinds of open questions, in the order admin should look at them. */
export const WAITING_KINDS: Record<string, string> = { member: 'New members', hold: 'Entries to check', parent: 'Sires and dams to confirm', covering: 'Coverings to confirm', foal: 'Mares in foal to confirm', claim: 'Ownership claims', show: 'Show records', report: 'Reported mistakes', conduct: 'Reported members', dna: 'DNA reports', transfer: 'Horses sent to you', sale: 'Horses sold to you' }

export const percentUsed = (bytes: number) => Math.floor(bytes / FREE_BYTES * 100)
export const megabytes = (bytes: number) => Math.round(bytes / 1024 / 1024)
const daysSince = (at: Date, now: Date) => Math.floor((+now - +at) / 864e5)
export const waited = (at: Date, now: Date) => { const n = daysSince(at, now); return n < 1 ? 'The oldest came today' : n === 1 ? 'The oldest waits for 1 day' : `The oldest waits for ${n} days` }

/** What admin has to act on, most urgent first. */
export function warnings(s: { bytes: number; backup: Date | null; daily: Date | null; contact: string }, now: Date) {
  const out: string[] = [], used = percentUsed(s.bytes)
  if (used >= WARN_AT) out.push(`The free storage is ${used}% full. When it is full, nobody can save anything. Move the photos to the free file store first.`)
  if (s.backup && daysSince(s.backup, now) >= BACKUP_DAYS) out.push(`The last backup was ${daysSince(s.backup, now)} days ago. It should run twice a week. Look under Actions on GitHub.`)
  if (s.daily && daysSince(s.daily, now) >= DAILY_DAYS) out.push(`The daily run has not worked for ${daysSince(s.daily, now)} days, so reminders are not sent.`)
  if (isDummy(s.contact)) out.push('The complaints contact on the Terms page is still a dummy. Enter the real name and email below, under Complaints contact, before the site opens to everybody.')
  return out
}
