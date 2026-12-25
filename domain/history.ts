import { later } from './language.ts'

export type Change = { text: string; name?: string; byAdmin?: boolean }
/** What everybody may read of the log of a horse. A line that is not named here stays with admin, so a new kind of line is never public by accident.
 *  Only the names of parents are taken over: they stand on the page anyway. */
const PUBLIC: [RegExp, string, boolean?][] = [
  [/^Named (?<name>.+) \([A-Z]+-\d+\) as sire$/, later('Sire named: {name}')], [/^Named (?<name>.+) \([A-Z]+-\d+\) as dam$/, later('Dam named: {name}')],
  [/^Removed (?<name>.+) as sire$/, later('Sire removed: {name}')], [/^Removed (?<name>.+) as dam$/, later('Dam removed: {name}')],
  [/^Named (?<name>.+) \([A-Z]+-\d+\) as .+, (?:sire|dam) not known$/, later('Ancestor named: {name}')], [/^Removed (?<name>.+) as (?!sire$|dam$).+$/, later('Ancestor removed: {name}')],
  [/^Verified the sire$/, later('Sire verified')], [/^Verified the dam$/, later('Dam verified')], [/^Rejected the sire$/, later('Sire rejected')], [/^Rejected the dam$/, later('Dam rejected')],
  [/^Accepted the transfer$/, later('Moved to a new owner')], [/^Sold to /, later('Sold to a new owner')], [/^Accepted the horse as its new owner$/, later('The new owner confirmed the sale')], [/^(Sale undone|Said that this horse was not sold to them)$/, later('The sale was undone')],
  [/^Approved the ownership claim/, later('Ownership claim approved'), true],
  [/^Sent a DNA report$/, later('DNA report sent')], [/^DNA report: verified$/, later('DNA verified'), true], [/^DNA report: mismatch$/, later('DNA did not match'), true],
  [/^Joined with the duplicate /, later('Joined with a duplicate entry'), true], [/^Took the join of /, later('Separated from a duplicate entry'), true],
  [/^Edited details.*: was .+, born /, later('Name or birth date changed')],
  [/^Added (?!show record: |a photo$|a video link$)/, later('Added to the studbook')],
]
export function publicChange(what: string): Change | null {
  for (const [line, text, byAdmin] of PUBLIC) { const m = line.exec(what); if (m) return { text, name: m.groups?.name, byAdmin } }
  return null
}
