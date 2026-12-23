/** The first rows as they are and the rest as one row without a name, so that a horse with foals over thirty years still fits a phone. Rows of unknown value, named '', come last. */
export function topRows(rows: { of: string; n: number }[], most: number): { of: string | null; n: number }[] {
  const known = rows.filter(r => r.of), unknown = rows.filter(r => !r.of)
  if (known.length <= most) return [...known, ...unknown]
  return [...known.slice(0, most - 1), { of: null, n: known.slice(most - 1).reduce((a, r) => a + r.n, 0) }, ...unknown]
}
