// Bloodline rules with no database or framework, so they can be tested alone. Dates are 'YYYY-MM-DD'.

/** Classes and results as Marwari shows announce them. */
export const SHOW_CLASSES = ['Stallion', 'Brood mare', 'Colt, two teeth', 'Colt, milk teeth', 'Filly, two teeth', 'Filly, milk teeth', 'Best animal of the show', 'Chal (gait)', 'Horse dance', 'Other']
export const SHOW_RESULTS = ['First', 'Second', 'Third', 'Fourth or consolation', 'Winner', 'Champion', 'Reserve champion']

export type Owned = { person_id: number | null; from_date: string | null }
export type Birth = { born: string | null; born_year_only: boolean }

/** ICAR study of Marwari mares: mean 344 days, seen range 315 to 388. */
export const PREGNANCY = { usual: 345, min: 315, max: 388 }
/** Two-teeth age, about 30 months. */
export const MIN_MARE_DAYS = 913
export const MIN_STALLION_DAYS = 700

const DAY = 864e5
export const days = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / DAY
export const plus = (d: string, n: number) => new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10)
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
export const dueDate = (covered: string) => plus(covered, PREGNANCY.usual)

/** Same key for spellings such as Raja, Raaja and RAJA. */
export const nameKey = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '').replace(/(.)\1+/gu, '$1')

/** Owners in order, oldest first. */
export function ownerOn(owners: Owned[], date: string) {
  let who = owners[0]?.person_id ?? null
  for (const o of owners) if (!o.from_date || o.from_date <= date) who = o.person_id
  return who
}
const same = (a: number | null, b: number | null) => a === b ? a : null

/** Who confirms the sire: the stallion's owner on the covering day. null = admin.
 *  With no covering date the possible window is used, and admin decides if the owner changed inside it. */
export function sireApprover(owners: Owned[], foal: Birth, covered: string | null) {
  if (covered) return ownerOn(owners, covered)
  if (!foal.born) return owners.length === 1 ? owners[0].person_id : null
  const slack = foal.born_year_only ? 184 : 0
  return same(ownerOn(owners, plus(foal.born, -PREGNANCY.max - slack)), ownerOn(owners, plus(foal.born, -PREGNANCY.min + slack)))
}
/** Who confirms the dam: the mare's owner on the day of birth. null = admin. */
export function damApprover(owners: Owned[], foal: Birth) {
  if (!foal.born) return owners.length === 1 ? owners[0].person_id : null
  if (!foal.born_year_only) return ownerOn(owners, foal.born)
  return same(ownerOn(owners, plus(foal.born, -184)), ownerOn(owners, plus(foal.born, 184)))
}
/** Oldest the horse could have been on that day; null when its birth is not known. */
export const ageOn = (h: Birth, date: string) => h.born ? days(h.born, date) + (h.born_year_only ? 184 : 0) : null

type Named = Birth & { name: string }
/** Returns the problem in words, or null when the parents can fit. */
export function parentProblem(foal: Birth, sire: Named | null, dam: Named | null, covered: string | null) {
  if (!foal.born) return null
  const slack = foal.born_year_only ? 184 : 0
  if (covered && !foal.born_year_only) {
    const n = days(covered, foal.born)
    if (n < 300 || n > 400) return `Covering and birth dates do not fit a normal pregnancy (about ${PREGNANCY.usual} days).`
  }
  const s = sire && ageOn(sire, foal.born), d = dam && ageOn(dam, foal.born)
  if (sire && s !== null && s + slack < MIN_STALLION_DAYS + PREGNANCY.min) return `${sire.name} was too young to be the sire.`
  if (dam && d !== null && d + slack < MIN_MARE_DAYS + PREGNANCY.min) return `${dam.name} was too young to have this foal.`
  return null
}
/** A mare cannot normally have two foals this close together. */
export function tooClose(a: Birth, b: Birth) {
  if (!a.born || !b.born) return false
  if (a.born_year_only || b.born_year_only) return a.born.slice(0, 4) === b.born.slice(0, 4)
  return Math.abs(days(a.born, b.born)) < PREGNANCY.min
}
export function kind(h: Birth & { sex: string }) {
  const young = h.born !== null && days(h.born, today()) < 1461
  return h.sex === 'male' ? (young ? 'Colt' : 'Stallion') : (young ? 'Filly' : 'Mare')
}

/** Ancestors found on both sides, such as "3 × 4": third generation on the sire's side, fourth on the dam's.
 *  An ancestor that repeats only because its own foal repeats is left out. */
export function commonAncestors(nodes: { path: string; id: number; name: string; status: string }[]) {
  const ok = nodes.filter(n => n.status !== 'rejected'), at = new Map(ok.map(n => [n.path, n.id])), by = new Map<number, typeof ok>()
  for (const n of ok) by.set(n.id, [...(by.get(n.id) ?? []), n])
  const both = (l: typeof ok) => l.some(n => n.path[0] === 's') && l.some(n => n.path[0] === 'd')
  return [...by.values()].filter(l => both(l) && new Set(l.map(n => at.get(n.path.slice(0, -1)) ?? n.path)).size > 1).map(l => {
    const gens = (side: string) => l.filter(n => n.path[0] === side).map(n => n.path.length).sort()
    return { id: l[0].id, name: l[0].name, sire: gens('s'), dam: gens('d') }
  })
}
