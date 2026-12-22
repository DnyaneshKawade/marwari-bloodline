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
