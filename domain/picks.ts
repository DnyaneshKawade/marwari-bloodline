/** Questions that can be answered together. The others each need a paper or a call first: claims, reports, DNA, a horse that changes hands. */
export const TOGETHER = ['member', 'hold', 'show', 'sire', 'dam'] as const
export type Pick = { what: (typeof TOGETHER)[number]; id: number; parent: number }
export const MANY = 50

export const pickOf = (what: Pick['what'], id: number, parent = 0) => `${what}:${id}:${parent}`
/** Reads what was ticked. Anything that is not such a question is left out, and nothing counts twice. */
export const readPicks = (all: string[]): Pick[] => [...new Set(all)].flatMap(s => {
  const m = /^(\w+):([1-9]\d{0,8}):(\d{1,9})$/.exec(s), what = TOGETHER.find(x => x === m?.[1])
  return m && what ? [{ what, id: +m[2], parent: +m[3] }] : []
})
