/**
 * Names of relations. A path leads from a horse up to an ancestor: 's' is its sire, 'ds' the sire of its dam.
 */
export type Sex = 'male' | 'female'
const isDam = (path: string) => path.at(-1) === 'd'

/**
 * What a card in the bloodline says. The languages of India have a word for each grandparent and
 * great-grandparent, so each has its own sentence to translate; English then drops the side, which the tree shows.
 */
export const ANCESTOR: Record<string, string> = {
  s: 'Sire', d: 'Dam', ss: 'Paternal grandsire', sd: 'Paternal granddam', ds: 'Maternal grandsire', dd: 'Maternal granddam',
  sss: "Sire's paternal great-grandsire", ssd: "Sire's paternal great-granddam", sds: "Sire's maternal great-grandsire", sdd: "Sire's maternal great-granddam",
  dss: "Dam's paternal great-grandsire", dsd: "Dam's paternal great-granddam", dds: "Dam's maternal great-grandsire", ddd: "Dam's maternal great-granddam",
}
/** From the fourth generation on, one name for the males and one for the females. */
const FAR = [['Great-great-grandsire', 'Great-great-granddam'], ['Fifth generation, sire', 'Fifth generation, dam'], ['Sixth generation, sire', 'Sixth generation, dam']]
/** Further back only the number changes. */
const FARTHER = ['Generation {n}, sire', 'Generation {n}, dam']
/** The whole bloodline is shown. This only stops a mistake in the records from filling the page. */
export const GENERATIONS = 10
export function ancestorName(t: (s: string, fill?: { n: number }) => string, path: string) {
  const name = (ANCESTOR[path] ? t(ANCESTOR[path]) : t((FAR[path.length - 4] ?? FARTHER)[+isDam(path)], { n: path.length })).replace(/^(?:(?:Sire|Dam)'s )?(?:paternal|maternal) /i, '')
  return name[0].toUpperCase() + name.slice(1)
}
/** An ancestor that can be named although the one before is not known. */
export const isGap = (path: string) => /^[sd]{2,4}$/.test(path)
export const ANCESTOR_NAMES = [...Object.values(ANCESTOR), ...FAR.flat(), ...FARTHER]

/** "sire", "paternal grandsire", "great-grandsire (sire's dam's sire)" */
export function ancestorInEnglish(path: string) {
  const end = isDam(path) ? 'dam' : 'sire', way = [...path].map(c => c === 's' ? 'sire' : 'dam').join("'s ")
  if (path.length === 1) return end
  if (path.length === 2) return `${path[0] === 's' ? 'paternal' : 'maternal'} grand${end}`
  return `${'great-'.repeat(path.length - 2)}grand${end} (${way})`
}

const HINGLISH: Record<string, string> = { s: 'baap', d: 'maa', ss: 'dada', sd: 'dadi', ds: 'nana', dd: 'nani', sss: 'pardada', ssd: 'pardadi', dds: 'parnana', ddd: 'parnani' }
/** "ka pardada", or for a relation without a word of its own "ki dadi ka baap". */
export function ancestorInHinglish(path: string) {
  let first = Math.min(3, path.length)
  while (!HINGLISH[path.slice(0, first)]) first--
  const steps = [path.slice(0, first), ...path.slice(first)]
  return steps.map((p, i) => `${isDam(p) ? 'ki' : i < steps.length - 1 ? 'ke' : 'ka'} ${HINGLISH[p]}`).join(' ')
}

/** What a horse is to the ancestor at the end of this path: "grandson", "pota". */
export function descendant(path: string, sex: Sex, hinglish: boolean) {
  const he = sex === 'male'
  if (!hinglish) return `${'great-'.repeat(Math.max(0, path.length - 2))}${path.length > 1 ? 'grand' : ''}${he ? 'son' : 'daughter'}`
  const child = he ? 'beta' : 'beti'
  if (path.length === 1) return child
  // The ancestor's own child is the last but one on the path; a grandchild through a daughter has another word.
  const grand = (viaDam: boolean, male: boolean) => viaDam ? male ? 'nawasa' : 'nawasi' : male ? 'pota' : 'poti'
  if (path.length === 2) return grand(path[0] === 'd', he)
  if (path === 'sss' || path === 'ssd') return he ? 'parpota' : 'parpoti'
  // From the ancestor down: its grandchild first, then the foals after it. "pote ka beta", "nawasi ki beti"
  const down = path.slice(0, -1).split('').reverse(), names = [grand(down[0] === 'd', down[1] === 's'), ...down.slice(2).map(c => c === 's' ? 'beta' : 'beti'), child]
  const last = names.length - 1, bent = names.map((n, i) => i < last ? n.replace(/a$/, 'e') : n)
  return bent.reduce((all, n, i) => `${all} ${n.endsWith('i') ? 'ki' : i === last ? 'ka' : 'ke'} ${n}`)
}

/**
 * What the first horse is to the second when they share an ancestor: a and b are the paths to it.
 * Null when there is no everyday word for it.
 */
export function sideways(a: string, b: string, sex: Sex, hinglish: boolean): string | null {
  const he = sex === 'male'
  if (a.length === 1 && b.length === 2) {
    if (!hinglish) return he ? 'uncle' : 'aunt'
    return b[0] === 's' ? he ? 'chacha' : 'bua' : he ? 'mama' : 'mausi'
  }
  if (a.length === 2 && b.length === 1) return hinglish ? null : he ? 'nephew' : 'niece'
  if (a.length === 2 && b.length === 2) return 'cousin'
  return null
}
