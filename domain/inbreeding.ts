/** Who the parents of each horse are, by id. */
export type Family = Map<number, { sire?: number; dam?: number }>

/**
 * Wright's inbreeding coefficient through kinship: the chance that the two copies of a gene, one
 * from each parent, come from the same ancestor. 0.25 for the foal of a full brother and sister.
 *
 * kinship(a, a) = (1 + F(a)) / 2, and kinship(a, b) = the mean over the parents of whichever horse
 * is deeper in the tree, because the deeper one can never be an ancestor of the other. Every pair
 * is worked out once and remembered, so the work grows with pairs of ancestors, not with paths.
 */
export function kinshipOf(family: Family) {
  const depths = new Map<number, number>(), pairs = new Map<string, number>()
  const depth = (id: number, below: Set<number> = new Set()): number => {
    const known = depths.get(id)
    if (known !== undefined) return known
    if (below.has(id)) throw new Error(`Horse ${id} is its own ancestor`)
    below.add(id)
    const p = family.get(id), d = 1 + Math.max(p?.sire ? depth(p.sire, below) : 0, p?.dam ? depth(p.dam, below) : 0)
    below.delete(id)
    depths.set(id, d)
    return d
  }
  const kinship = (a?: number, b?: number): number => {
    if (!a || !b) return 0
    const key = a < b ? `${a}:${b}` : `${b}:${a}`, known = pairs.get(key)
    if (known !== undefined) return known
    const [deep, other] = depth(a) >= depth(b) ? [a, b] : [b, a], p = family.get(deep)
    const k = a === b ? (1 + kinship(p?.sire, p?.dam)) / 2 : (kinship(p?.sire, other) + kinship(p?.dam, other)) / 2
    pairs.set(key, k)
    return k
  }
  return kinship
}
/** Inbreeding of a foal from these two parents, from 0 to 1. */
export const inbreeding = (family: Family, sire: number, dam: number) => kinshipOf(family)(sire, dam)

export const percent = (f: number) => (f * 100).toLocaleString('en-IN', { maximumFractionDigits: 2 }) + '%'
/** The result in words, next to pairings that breeders know. */
export function inbreedingLevel(f: number) {
  if (f === 0) return 'No common ancestor in the recorded bloodline.'
  if (f < 0.0625) return 'Lower than a pairing of first cousins (6.25%).'
  if (f < 0.125) return 'About as close as first cousins (6.25%), or closer.'
  if (f < 0.25) return 'About as close as a half brother and half sister (12.5%), or closer.'
  return 'As close as a full brother and sister (25%), or closer.'
}
